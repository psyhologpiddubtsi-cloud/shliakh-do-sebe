const menuButton = document.querySelector('.menu-toggle');
const mainNav = document.querySelector('.main-nav');

menuButton.addEventListener('click', () => {
  const open = mainNav.classList.toggle('open');
  menuButton.setAttribute('aria-expanded', String(open));
});

mainNav.querySelectorAll('a').forEach(link => {
  link.addEventListener('click', () => {
    mainNav.classList.remove('open');
    menuButton.setAttribute('aria-expanded', 'false');
  });
});

document.querySelectorAll('.component-tab').forEach(tab => {
  tab.addEventListener('click', () => {
    const panelName = tab.dataset.panel;
    document.querySelectorAll('.component-tab').forEach(item => {
      const active = item === tab;
      item.classList.toggle('active', active);
      item.setAttribute('aria-selected', String(active));
    });
    document.querySelectorAll('.component-panel').forEach(panel => {
      const active = panel.dataset.panel === panelName;
      panel.classList.toggle('active', active);
      panel.hidden = !active;
    });
  });
});

document.querySelectorAll('[data-save]').forEach(button => {
  const id = button.dataset.save;
  const textarea = document.getElementById(id);
  textarea.value = localStorage.getItem(id) || '';
  button.addEventListener('click', () => {
    localStorage.setItem(id, textarea.value);
    const status = button.nextElementSibling;
    status.textContent = 'Збережено на цьому пристрої';
    setTimeout(() => { status.textContent = ''; }, 3000);
  });
});

const knowExerciseNames = {
  strengths: 'Мої сильні сторони',
  interests: 'Що мене захоплює?',
  values: 'Мої цінності',
  compass: 'Мій внутрішній компас',
  future: 'Я через 5 років',
  resources: 'Мої ресурси та можливості'
};

document.querySelectorAll('[data-exercise-link]').forEach(link => {
  link.addEventListener('click', () => {
    const exerciseId = link.dataset.exerciseLink;
    document.querySelectorAll('[data-exercise-link]').forEach(item => item.classList.toggle('active', item === link));
    document.querySelectorAll('[data-exercise]').forEach(exercise => {
      const active = exercise.id === exerciseId;
      exercise.hidden = !active;
      exercise.classList.toggle('active', active);
    });
  });
});

document.querySelectorAll('.choice-chip').forEach(chip => {
  chip.addEventListener('click', () => {
    const group = chip.closest('[data-choice-group]');
    const limit = Number(group.dataset.choiceLimit || 0);
    if (!chip.classList.contains('selected') && limit > 0) {
      const selectedCount = group.querySelectorAll('.choice-chip.selected').length;
      if (selectedCount >= limit) {
        showToast(`Можна обрати до ${limit} цінностей`);
        return;
      }
    }
    chip.classList.toggle('selected');
  });
});

function getKnowSelections(exerciseId) {
  const exercise = document.getElementById(exerciseId);
  if (!exercise) return [];
  const selections = [];
  exercise.querySelectorAll('.choice-chip.selected').forEach(chip => selections.push(chip.dataset.choice));
  exercise.querySelectorAll('.choice-check input:checked').forEach(input => selections.push(input.value));
  return selections;
}

function restoreKnowExercise(exerciseId) {
  const saved = JSON.parse(localStorage.getItem(`know-${exerciseId}`) || 'null');
  if (!saved) return;
  const exercise = document.getElementById(exerciseId);
  if (!exercise) return;
  exercise.querySelectorAll('.choice-chip').forEach(chip => {
    chip.classList.toggle('selected', (saved.selections || []).includes(chip.dataset.choice));
  });
  exercise.querySelectorAll('.choice-check input').forEach(input => {
    input.checked = (saved.selections || []).includes(input.value);
  });
  exercise.querySelectorAll('textarea').forEach(textarea => {
    if (saved.answers && Object.prototype.hasOwnProperty.call(saved.answers, textarea.id)) {
      textarea.value = saved.answers[textarea.id];
    }
  });
}

Object.keys(knowExerciseNames).forEach(restoreKnowExercise);

document.querySelectorAll('[data-save-know]').forEach(button => {
  button.addEventListener('click', () => {
    const exerciseId = button.dataset.saveKnow;
    const exercise = document.getElementById(exerciseId);
    const answers = {};
    exercise.querySelectorAll('textarea').forEach(textarea => {
      answers[textarea.id] = textarea.value;
    });
    localStorage.setItem(`know-${exerciseId}`, JSON.stringify({
      selections: getKnowSelections(exerciseId),
      answers
    }));
    const status = button.nextElementSibling;
    status.textContent = 'Вправу збережено на цьому пристрої';
    setTimeout(() => { status.textContent = ''; }, 3000);
  });
});

function renderKnowResults() {
  const output = document.getElementById('know-results-output');
  let hasContent = false;
  let html = '';

  Object.entries(knowExerciseNames).forEach(([exerciseId, title]) => {
    const saved = JSON.parse(localStorage.getItem(`know-${exerciseId}`) || 'null');
    if (!saved) return;
    const selections = saved.selections || [];
    const answers = saved.answers || {};
    const answerValues = Object.values(answers).filter(value => value && value.trim());
    if (!selections.length && !answerValues.length) return;

    hasContent = true;
    html += `<h5>${title}</h5>`;
    if (selections.length) html += `<p><strong>Позначено:</strong> ${selections.map(value => escapeKnowHtml(value)).join(', ')}</p>`;
    Object.entries(answers).forEach(([fieldId, value]) => {
      if (!value || !value.trim()) return;
      const label = document.querySelector(`label[for="${fieldId}"]`);
      const labelText = label ? label.textContent.replace(/^\s+|\s+$/g, '').replace(/\n/g, ' ').trim() : fieldId;
      html += `<p><strong>${escapeKnowHtml(labelText)}:</strong> ${escapeKnowHtml(value)}</p>`;
    });
  });

  output.innerHTML = hasContent
    ? html
    : '<p>Поки немає збережених відповідей. Оберіть вправу, заповніть її та натисніть «Зберегти вправу».</p>';
  output.classList.add('visible');
  output.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function escapeKnowHtml(value) {
  const element = document.createElement('span');
  element.textContent = value;
  return element.innerHTML;
}

document.getElementById('show-know-results').addEventListener('click', renderKnowResults);
document.getElementById('clear-know-results').addEventListener('click', () => {
  if (!window.confirm('Очистити всі збережені відповіді у розділі «Пізнаю»?')) return;
  Object.keys(knowExerciseNames).forEach(exerciseId => localStorage.removeItem(`know-${exerciseId}`));
  document.querySelectorAll('#panel-know textarea').forEach(textarea => { textarea.value = ''; });
  document.querySelectorAll('#panel-know .choice-chip.selected').forEach(chip => chip.classList.remove('selected'));
  document.querySelectorAll('#panel-know .choice-check input').forEach(input => { input.checked = false; });
  const output = document.getElementById('know-results-output');
  output.innerHTML = '<p>Записи розділу «Пізнаю» очищено.</p>';
  output.classList.add('visible');
  showToast('Записи розділу очищено');
});

const feelExerciseNames = {
  diary: 'Щоденник емоцій',
  wheel: 'Колесо емоцій',
  behind: 'Що стоїть за моєю емоцією?',
  suitcase: 'Моя валізка ресурсів',
  calmplace: 'Місце спокою',
  plan: 'Мій план підтримки у складній ситуації'
};

document.querySelectorAll('[data-feel-section]').forEach(link => {
  link.addEventListener('click', () => {
    const sectionId = link.dataset.feelSection;
    document.querySelectorAll('[data-feel-section]').forEach(item => item.classList.toggle('active', item === link));
    document.querySelectorAll('[data-feel-section-panel]').forEach(panel => {
      const active = panel.dataset.feelSectionPanel === sectionId;
      panel.hidden = !active;
      panel.classList.toggle('active', active);
    });
  });
});

document.querySelectorAll('.feel-mood, .wheel-family, .wheel-shade').forEach(button => {
  button.addEventListener('click', () => {
    if (button.classList.contains('wheel-family')) {
      button.parentElement.querySelectorAll('.wheel-family').forEach(item => item.classList.remove('selected'));
    }
    button.classList.toggle('selected');
  });
});

function getFeelSelections(exerciseId) {
  const exercise = document.querySelector(`[data-feel-exercise="${exerciseId}"]`);
  if (!exercise) return [];
  const selections = [];
  exercise.querySelectorAll('.selected[data-feel-choice]').forEach(button => selections.push(button.dataset.feelChoice));
  exercise.querySelectorAll('.wheel-family.selected').forEach(button => selections.push(button.dataset.wheelFamily));
  exercise.querySelectorAll('.choice-check input:checked').forEach(input => selections.push(input.value));
  return selections;
}

function restoreFeelExercise(exerciseId) {
  const saved = JSON.parse(localStorage.getItem(`feel-${exerciseId}`) || 'null');
  if (!saved) return;
  const exercise = document.querySelector(`[data-feel-exercise="${exerciseId}"]`);
  if (!exercise) return;
  exercise.querySelectorAll('[data-feel-choice], [data-wheel-family]').forEach(button => {
    const choice = button.dataset.feelChoice || button.dataset.wheelFamily;
    button.classList.toggle('selected', (saved.selections || []).includes(choice));
  });
  exercise.querySelectorAll('.choice-check input').forEach(input => {
    input.checked = (saved.selections || []).includes(input.value);
  });
  exercise.querySelectorAll('textarea').forEach(textarea => {
    if (saved.answers && Object.prototype.hasOwnProperty.call(saved.answers, textarea.id)) {
      textarea.value = saved.answers[textarea.id];
    }
  });
}

Object.keys(feelExerciseNames).forEach(restoreFeelExercise);

document.querySelectorAll('[data-save-feel]').forEach(button => {
  button.addEventListener('click', () => {
    const exerciseId = button.dataset.saveFeel;
    const exercise = document.querySelector(`[data-feel-exercise="${exerciseId}"]`);
    const answers = {};
    exercise.querySelectorAll('textarea').forEach(textarea => {
      answers[textarea.id] = textarea.value;
    });
    localStorage.setItem(`feel-${exerciseId}`, JSON.stringify({
      selections: getFeelSelections(exerciseId),
      answers
    }));
    const status = button.nextElementSibling;
    status.textContent = 'Вправу збережено на цьому пристрої';
    setTimeout(() => { status.textContent = ''; }, 3000);
  });
});

function renderFeelResults() {
  const output = document.getElementById('feel-results-output');
  let hasContent = false;
  let html = '';

  Object.entries(feelExerciseNames).forEach(([exerciseId, title]) => {
    const saved = JSON.parse(localStorage.getItem(`feel-${exerciseId}`) || 'null');
    if (!saved) return;
    const selections = saved.selections || [];
    const answers = saved.answers || {};
    const answerValues = Object.values(answers).filter(value => value && value.trim());
    if (!selections.length && !answerValues.length) return;

    hasContent = true;
    html += `<h5>${title}</h5>`;
    if (selections.length) html += `<p><strong>Позначено:</strong> ${selections.map(value => escapeKnowHtml(value)).join(', ')}</p>`;
    Object.entries(answers).forEach(([fieldId, value]) => {
      if (!value || !value.trim()) return;
      const label = document.querySelector(`label[for="${fieldId}"]`);
      const labelText = label ? label.textContent.replace(/^\s+|\s+$/g, '').replace(/\n/g, ' ').trim() : fieldId;
      html += `<p><strong>${escapeKnowHtml(labelText)}:</strong> ${escapeKnowHtml(value)}</p>`;
    });
  });

  output.innerHTML = hasContent
    ? html
    : '<p>Поки немає збережених відповідей. Оберіть вправу, заповніть її та натисніть «Зберегти».</p>';
  output.classList.add('visible');
  output.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

document.getElementById('show-feel-results').addEventListener('click', renderFeelResults);
document.getElementById('clear-feel-results').addEventListener('click', () => {
  if (!window.confirm('Очистити всі збережені відповіді у розділі «Відчуваю»?')) return;
  Object.keys(feelExerciseNames).forEach(exerciseId => localStorage.removeItem(`feel-${exerciseId}`));
  document.querySelectorAll('#panel-feel textarea').forEach(textarea => { textarea.value = ''; });
  document.querySelectorAll('#panel-feel .selected').forEach(button => button.classList.remove('selected'));
  document.querySelectorAll('#panel-feel .choice-check input').forEach(input => { input.checked = false; });
  const output = document.getElementById('feel-results-output');
  output.innerHTML = '<p>Записи розділу «Відчуваю» очищено.</p>';
  output.classList.add('visible');
  showToast('Записи розділу очищено');
});

const toast = document.getElementById('toast');
function showToast(message) {
  toast.textContent = message;
  toast.classList.add('visible');
  setTimeout(() => toast.classList.remove('visible'), 2600);
}

const goalsExerciseNames = {
  wishmap: 'Моя карта бажань',
  fiveyears: 'Моє майбутнє через 5 років',
  dreamgoal: 'Від мрії до мети',
  steps: 'Маленькі кроки до великої мети',
  engine: 'Мій мотиваційний двигун',
  setback: 'Що робити, коли не виходить?',
  progress: 'Мій прогрес'
};

document.querySelectorAll('[data-goals-section]').forEach(link => {
  link.addEventListener('click', () => {
    const sectionId = link.dataset.goalsSection;
    document.querySelectorAll('[data-goals-section]').forEach(item => item.classList.toggle('active', item === link));
    document.querySelectorAll('[data-goals-panel]').forEach(panel => {
      const active = panel.dataset.goalsPanel === sectionId;
      panel.hidden = !active;
      panel.classList.toggle('active', active);
    });
  });
});

document.querySelectorAll('.engine-choice, .alternative-choice, .progress-level').forEach(button => {
  button.addEventListener('click', () => {
    if (button.classList.contains('progress-level')) {
      button.parentElement.querySelectorAll('.progress-level').forEach(item => item.classList.remove('selected'));
    }
    button.classList.toggle('selected');
  });
});

function getGoalsSelections(exerciseId) {
  const exercise = document.querySelector(`[data-goals-exercise="${exerciseId}"]`);
  if (!exercise) return [];
  const selections = [];
  exercise.querySelectorAll('.selected[data-goals-choice], .selected[data-progress]').forEach(button => {
    selections.push(button.dataset.goalsChoice || `${button.dataset.progress}/5`);
  });
  return selections;
}

function collectGoalsAnswers(exerciseId) {
  const exercise = document.querySelector(`[data-goals-exercise="${exerciseId}"]`);
  const answers = {};
  if (!exercise) return answers;
  exercise.querySelectorAll('textarea, input').forEach(field => {
    if (field.id) answers[field.id] = field.value;
  });
  if (exerciseId === 'steps') {
    answers.goalSteps = [...exercise.querySelectorAll('.goal-step-row input')].map(input => input.value).filter(Boolean);
  }
  return answers;
}

function restoreGoalsExercise(exerciseId) {
  const saved = JSON.parse(localStorage.getItem(`goals-${exerciseId}`) || 'null');
  if (!saved) return;
  const exercise = document.querySelector(`[data-goals-exercise="${exerciseId}"]`);
  if (!exercise) return;
  exercise.querySelectorAll('[data-goals-choice], [data-progress]').forEach(button => {
    const choice = button.dataset.goalsChoice || `${button.dataset.progress}/5`;
    button.classList.toggle('selected', (saved.selections || []).includes(choice));
  });
  if (exerciseId === 'steps' && saved.answers && saved.answers.goalSteps) {
    const list = document.getElementById('goal-steps-list');
    list.innerHTML = '';
    saved.answers.goalSteps.forEach((value, index) => addGoalStep(value, index + 1));
  }
  exercise.querySelectorAll('textarea, input').forEach(field => {
    if (saved.answers && Object.prototype.hasOwnProperty.call(saved.answers, field.id)) {
      field.value = saved.answers[field.id];
    }
  });
}

Object.keys(goalsExerciseNames).forEach(restoreGoalsExercise);

document.querySelectorAll('[data-save-goals]').forEach(button => {
  button.addEventListener('click', () => {
    const exerciseId = button.dataset.saveGoals;
    localStorage.setItem(`goals-${exerciseId}`, JSON.stringify({
      selections: getGoalsSelections(exerciseId),
      answers: collectGoalsAnswers(exerciseId)
    }));
    const status = button.nextElementSibling;
    status.textContent = 'Вправу збережено на цьому пристрої';
    setTimeout(() => { status.textContent = ''; }, 3000);
  });
});

function addGoalStep(value = '', number) {
  const list = document.getElementById('goal-steps-list');
  if (!number) number = list.children.length + 1;
  if (list.children.length >= 5 && !value) return;
  const row = document.createElement('div');
  row.className = 'goal-step-row';
  row.innerHTML = `<span class="goal-step-number">${number}</span><input type="text" aria-label="Крок ${number}" placeholder="Наприклад, знайти два джерела"><button type="button" class="goal-step-remove" aria-label="Видалити крок">×</button>`;
  row.querySelector('input').value = value;
  row.querySelector('.goal-step-remove').addEventListener('click', () => {
    row.remove();
    renumberGoalSteps();
  });
  list.appendChild(row);
  renumberGoalSteps();
}

function renumberGoalSteps() {
  [...document.querySelectorAll('#goal-steps-list .goal-step-row')].forEach((row, index) => {
    row.querySelector('.goal-step-number').textContent = index + 1;
    row.querySelector('input').setAttribute('aria-label', `Крок ${index + 1}`);
  });
}

if (!document.querySelector('#goal-steps-list').children.length) {
  addGoalStep();
  addGoalStep();
  addGoalStep();
}
document.getElementById('add-goal-step').addEventListener('click', () => addGoalStep());

document.getElementById('build-goal').addEventListener('click', () => {
  const dream = document.getElementById('dream-text').value.trim();
  const result = document.getElementById('goal-result').value.trim();
  const why = document.getElementById('goal-why').value.trim();
  const date = document.getElementById('goal-date').value.trim();
  const preview = document.getElementById('goal-preview');
  if (!dream && !result) {
    preview.textContent = 'Спочатку допиши мрію або конкретний результат — і з’явиться формулювання.';
    return;
  }
  preview.textContent = `Я хочу ${dream ? dream.toLowerCase().replace(/^я хочу\s*/, '').replace(/[.!]+$/, '') : 'рухатися до бажаної мети'}, і цей крок буде видно через: ${result || 'конкретний перевіряний результат'}${date ? `. Термін для першого етапу: ${date}` : ''}${why ? `. Це важливо, тому що ${why.toLowerCase()}` : ''}.`;
});

function renderGoalsResults() {
  const output = document.getElementById('goals-results-output');
  let hasContent = false;
  let html = '';

  Object.entries(goalsExerciseNames).forEach(([exerciseId, title]) => {
    const saved = JSON.parse(localStorage.getItem(`goals-${exerciseId}`) || 'null');
    if (!saved) return;
    const selections = saved.selections || [];
    const answers = saved.answers || {};
    const answerValues = Object.values(answers).filter(value => Array.isArray(value) ? value.length : value && value.trim());
    if (!selections.length && !answerValues.length) return;
    hasContent = true;
    html += `<h5>${title}</h5>`;
    if (selections.length) html += `<p><strong>Позначено:</strong> ${selections.map(value => escapeKnowHtml(value)).join(', ')}</p>`;
    Object.entries(answers).forEach(([fieldId, value]) => {
      if (Array.isArray(value)) {
        if (value.length) html += `<p><strong>Кроки:</strong> ${value.map(item => escapeKnowHtml(item)).join(' → ')}</p>`;
      } else if (value && value.trim()) {
        const label = document.querySelector(`label[for="${fieldId}"]`);
        const labelText = label ? label.textContent.replace(/^\s+|\s+$/g, '').replace(/\n/g, ' ').trim() : fieldId;
        html += `<p><strong>${escapeKnowHtml(labelText)}:</strong> ${escapeKnowHtml(value)}</p>`;
      }
    });
  });

  const plan = JSON.parse(localStorage.getItem('goals-motivation-plan') || 'null');
  if (plan) {
    hasContent = true;
    html += '<h5>Мій мотиваційний план</h5>';
    Object.entries(plan).forEach(([fieldId, value]) => {
      if (!value || !value.trim()) return;
      const label = document.querySelector(`label[for="${fieldId}"]`);
      const labelText = label ? label.textContent.replace(/^\s+|\s+$/g, '').replace(/\n/g, ' ').trim() : fieldId;
      html += `<p><strong>${escapeKnowHtml(labelText)}:</strong> ${escapeKnowHtml(value)}</p>`;
    });
  }

  output.innerHTML = hasContent
    ? html
    : '<p>Поки немає збережених цілей. Заповніть вправу та натисніть кнопку збереження.</p>';
  output.classList.add('visible');
  output.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

const motivationPlanFields = ['plan-goal', 'plan-term', 'plan-step-one', 'plan-obstacle', 'plan-help'];
const savedMotivationPlan = JSON.parse(localStorage.getItem('goals-motivation-plan') || 'null');
if (savedMotivationPlan) {
  motivationPlanFields.forEach(id => {
    if (savedMotivationPlan[id]) document.getElementById(id).value = savedMotivationPlan[id];
  });
}

document.getElementById('save-motivation-plan').addEventListener('click', () => {
  const plan = {};
  motivationPlanFields.forEach(id => { plan[id] = document.getElementById(id).value; });
  localStorage.setItem('goals-motivation-plan', JSON.stringify(plan));
  showToast('Мотиваційний план збережено');
  renderMotivationPlan();
});

function renderMotivationPlan() {
  const plan = JSON.parse(localStorage.getItem('goals-motivation-plan') || 'null');
  const output = document.getElementById('motivation-plan-output');
  if (!plan) {
    output.textContent = 'Заповніть поля мотиваційного плану й натисніть «Зберегти мотиваційний план».';
  } else {
    const labels = {
      'plan-goal': 'Мета',
      'plan-term': 'Термін',
      'plan-step-one': 'Перший крок',
      'plan-obstacle': 'Можлива перешкода',
      'plan-help': 'Спосіб подолання'
    };
    output.innerHTML = Object.entries(labels).map(([id, label]) =>
      `<strong>${label}:</strong> ${escapeKnowHtml(plan[id] || '—')}`
    ).join('<br>');
  }
  output.classList.add('visible');
}

document.getElementById('show-motivation-plan').addEventListener('click', renderMotivationPlan);
document.getElementById('show-goals-results').addEventListener('click', renderGoalsResults);
document.getElementById('clear-goals-results').addEventListener('click', () => {
  if (!window.confirm('Очистити всі збережені відповіді у розділі «Ставлю цілі»?')) return;
  Object.keys(goalsExerciseNames).forEach(exerciseId => localStorage.removeItem(`goals-${exerciseId}`));
  localStorage.removeItem('goals-motivation-plan');
  document.querySelectorAll('#panel-goals textarea, #panel-goals input').forEach(field => { field.value = ''; });
  document.querySelectorAll('#panel-goals .selected').forEach(button => button.classList.remove('selected'));
  document.querySelectorAll('#goal-steps-list .goal-step-row').forEach((row, index) => {
    if (index > 2) row.remove();
  });
  const output = document.getElementById('goals-results-output');
  output.innerHTML = '<p>Записи розділу «Ставлю цілі» очищено.</p>';
  output.classList.add('visible');
  document.getElementById('motivation-plan-output').classList.remove('visible');
  showToast('Записи розділу очищено');
});

document.querySelectorAll('[data-support]').forEach(input => {
  input.value = localStorage.getItem(`support-${input.dataset.support}`) || '';
});
document.getElementById('save-support').addEventListener('click', () => {
  document.querySelectorAll('[data-support]').forEach(input => {
    localStorage.setItem(`support-${input.dataset.support}`, input.value);
  });
  showToast('Твої опори збережено');
});

document.querySelectorAll('[data-tension]').forEach(input => {
  input.value = localStorage.getItem(`tension-${input.dataset.tension}`) || '';
});
document.getElementById('save-tension').addEventListener('click', () => {
  document.querySelectorAll('[data-tension]').forEach(input => {
    localStorage.setItem(`tension-${input.dataset.tension}`, input.value);
  });
  showToast('Розбір збережено');
});

const breathingButton = document.querySelector('[data-breathing]');
const breathingCircle = document.querySelector('.breathing-circle');
let breathingTimer;
breathingButton.addEventListener('click', () => {
  clearInterval(breathingTimer);
  let seconds = 60;
  breathingCircle.classList.add('active');
  breathingButton.disabled = true;
  breathingButton.textContent = 'Залишилось 60 с';
  breathingTimer = setInterval(() => {
    seconds -= 1;
    breathingButton.textContent = `Залишилось ${seconds} с`;
    if (seconds <= 0) {
      clearInterval(breathingTimer);
      breathingCircle.classList.remove('active');
      breathingButton.disabled = false;
      breathingButton.textContent = 'Пройти вправу ще раз';
    }
  }, 1000);
});

document.getElementById('stress-test').addEventListener('submit', event => {
  event.preventDefault();
  const form = new FormData(event.currentTarget);
  const score = [...form.values()].reduce((sum, value) => sum + Number(value), 0);
  const result = document.getElementById('stress-result');
  let message;
  if (score <= 2) {
    message = '<strong>Напруга зараз невисока.</strong> Це хороший момент, щоб помітити свої ресурси й продовжувати звичайний догляд про себе.';
  } else if (score <= 6) {
    message = '<strong>Напруга помітна.</strong> Спробуй скоротити навантаження, виконай вправу на дихання й поділися відчуттями з кимось близьким.';
  } else {
    message = '<strong>Напруга висока.</strong> Зараз варто звернутися до дорослого чи психологічного фахівця та не залишатися з цим самостійно.';
  }
  result.innerHTML = message;
  result.classList.add('visible');
});

const sphereContent = {
  human: {
    title: 'Сфера «люди»',
    text: 'Цікаво допомагати, навчати, лікувати, консультувати чи керувати спільною роботою?<br><br>Питання: чи подобається тобі розуміти мотивацію інших і вирішувати конфлікти?'
  },
  nature: {
    title: 'Сфера «природа»',
    text: 'Тягне до біології, екології, медицини, агрономії чи географії?<br><br>Питання: що тебе цікавить більше — дослідження, догляд чи захист довкілля?'
  },
  tech: {
    title: 'Сфера «технології»',
    text: 'Подобається створювати, налагоджувати, програмувати або розбиратися в техніці?<br><br>Питання: що приносить задоволення — логіка, дизайн рішень чи практичний результат?'
  },
  art: {
    title: 'Сфера «мистецтво»',
    text: 'Цікаві образи, слова, сцена, музика, дизайн чи креативна комунікація?<br><br>Питання: у чому ти готовий/готова довго вдосконалюватися навіть без миттєвої оцінки?'
  },
  me: {
    title: 'Починай із себе',
    text: 'Обери одну сферу, яка викликає найбільше питань. Знайди людину цієї професії, одне відео з праці та практичне завдання на день.'
  }
};

document.querySelectorAll('[data-sphere]').forEach(button => {
  button.addEventListener('click', () => {
    document.querySelectorAll('[data-sphere]').forEach(item => item.classList.remove('active'));
    button.classList.add('active');
    const content = sphereContent[button.dataset.sphere];
    document.getElementById('sphere-info').innerHTML = `<p class="card-kicker">Твоє дослідження</p><h3>${content.title}</h3><p>${content.text}</p>`;
  });
});

const articles = {
  resilience: {
    title: 'Що допомагає відновлюватися',
    intro: 'Резильєнтність — не уміння завжди бути сильним, а здатність поступово відновлюватися й отримувати підтримку.',
    sections: [
      ['Діяльні опори', 'Розкладена на маленькі кроки задача допомагає зменшити хаос. Один крок сьогодні достатній.'],
      ['Соціальні опори', 'Те, що ти назвав переживання вслух, не обов’язково має бути вирішене одразу. Важливий сам факт підтримки.'],
      ['Тілесні опори', 'Сон, вода, їжа й рух впливають на здатність витримувати напруження. Подбай про базове.']
    ]
  },
  anxiety: {
    title: 'Коли думки кружляють',
    intro: 'Тривожні думки часто говорять про те, що система турбується про небезпеку. Їй корисні конкретні факти й дія.',
    sections: [
      ['Назви реальне', 'Що відбувається зараз? Що вже відомо точно, а що є прогнозом або припущенням?'],
      ['Зменши темп', 'Зроби повільний подих: вдих на 4 рахунки, видих на 6 рахунків, повтори кілька разів.'],
      ['Обери крок', 'Визнач одне реальне діло на найближчі 10 хвилин: наповнити склянку, написати повідомлення, убрати зошит зі столу.']
    ]
  },
  decision: {
    title: 'Як приймати складні рішення',
    intro: 'Рішення рідко буває ідеальним. Більшість виборів стають зрозумілішими, якщо перевірити їх за кількома критеріями.',
    sections: [
      ['Почни з цінності', 'Який варіант найкраще підтримує те, що для тебе важливо: безпека, зростання, стосунки чи незалежність?'],
      ['Додай факти', 'Що відомо про варіанти? Якого досвіду бракує? У кого можна запитати?'],
      ['Зроби перевірку', 'Якщо наслідки незначні, спробуй маленький крок і оціні отриману інформацію.']
    ]
  }
};

const dialog = document.getElementById('article-dialog');
document.querySelectorAll('[data-article]').forEach(button => {
  button.addEventListener('click', () => {
    const article = articles[button.dataset.article];
    document.getElementById('article-content').innerHTML =
      `<p class="card-kicker">Електронна бібліотека</p><h2>${article.title}</h2><p>${article.intro}</p>` +
      article.sections.map(section => `<h3>${section[0]}</h3><p>${section[1]}</p>`).join('');
    dialog.showModal();
  });
});
document.querySelector('.dialog-close').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', event => {
  if (event.target === dialog) dialog.close();
});

const revealObserver = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('visible');
      revealObserver.unobserve(entry.target);
    }
  });
}, { threshold: 0.12 });
document.querySelectorAll('.reveal').forEach(element => revealObserver.observe(element));

const navLinks = [...document.querySelectorAll('.main-nav a')];
const sectionObserver = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      navLinks.forEach(link => link.classList.toggle('active', link.getAttribute('href') === `#${entry.target.id}`));
    }
  });
}, { rootMargin: '-35% 0px -55%', threshold: 0 });
document.querySelectorAll('main section[id]').forEach(section => sectionObserver.observe(section));
