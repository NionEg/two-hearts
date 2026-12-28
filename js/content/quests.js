(function () {
  'use strict';

  const N = (window.NASH2026 = window.NASH2026 || {});

  // Субквесты эпизода 1 «Зимний каток»: шаги идут строго по порядку,
  // формулировки — в стиле игры (повелительное наклонение, «ё», «»).
  // Статус каждого шага вычисляется по состоянию мира и сохранённого сюжета,
  // поэтому квест восстанавливается после перезагрузки и не расходится с миром.
  //
  // Трекер показывает: заголовок (локация текущего шага), жёлтую строку —
  // текущую задачу (goal) и список остальных субквестов: выполненные «✓» и
  // будущие «○». Внутри проката формулировка шага контекстная:
  // «Подойдите к стойке» → «Выходите на каток».

  function storyHas(story, id) {
    return story.indexOf(id) !== -1;
  }

  const episode1 = {
    id: 'episode1',
    title: 'Свидание на катке',
    steps: [
      { id: 'skates', text: 'Возьмите коньки в прокате' },
      { id: 'ice', text: 'Выйдите на лёд катка' },
      { id: 'pizza', text: 'Загляните к палатке «Пицца»' },
      { id: 'prize', text: 'Загляните к палатке «Розыгрыш»' },
      { id: 'return', text: 'Вернитесь к катку' },
      { id: 'skate', text: 'Катайтесь вместе ❤️' }
    ],

    // Коньки на руках: арендованы в этой сессии или сцена 2 (выход на лёд)
    // уже пройдена в сохранении — тогда шаг «Возьмите коньки» закрыт.
    skatesTaken: function (world, story) {
      return !!(world && world.rented) || storyHas(story, 'scene2');
    },

    // Прогресс по шагам: done[i] — выполнен ли шаг, current — индекс первого
    // невыполненного (-1, когда пройдены все).
    progress: function (world, story) {
      story = story || [];
      const done = [
        this.skatesTaken(world, story),
        storyHas(story, 'scene2'),
        storyHas(story, 'scene3'),
        storyHas(story, 'scene4'),
        storyHas(story, 'scene5') || storyHas(story, 'final'),
        storyHas(story, 'final')
      ];
      let current = -1;
      for (let i = 0; i < done.length; i++) {
        if (!done[i]) { current = i; break; }
      }
      return { done: done, current: current };
    },

    // Данные для квест-трекера: { title, goal, subquests: [{ text, state }] }.
    // subquests — все шаги, кроме текущего: state 'done' (✓) или 'todo' (○).
    // Возвращает null, пока стартовая сцена 1 не пройдена (квеста ещё нет).
    quest: function (world, story) {
      story = story || [];
      if (!world) return null;
      if (!storyHas(story, 'scene1')) return null;

      const prog = this.progress(world, story);
      const steps = this.steps;
      const inRental = world.location === 'rental';
      let cur = prog.current;
      if (cur === -1) cur = steps.length - 1; // всё пройдено — виден финальный шаг
      const step = steps[cur];

      let title = '';
      let goal = step.text;
      if (step.id === 'skates') {
        title = 'Прокат';
        goal = (inRental && !this.skatesTaken(world, story))
          ? 'Подойдите к стойке'
          : 'Возьмите коньки в прокате';
      } else if (step.id === 'ice') {
        if (inRental) {
          title = 'Прокат';
          goal = 'Выходите на каток';
        } else {
          title = 'Каток';
          goal = 'Выйдите на лёд катка';
        }
      } else if (step.id === 'pizza') {
        title = 'На льду катка';
        goal = 'Загляните к палатке «Пицца»';
      } else if (step.id === 'prize') {
        title = 'Палатка «Пицца»';
        goal = 'Загляните к палатке «Розыгрыш»';
      } else if (step.id === 'return') {
        title = 'Палатка «Розыгрыш»';
        goal = 'Вернитесь к катку';
      } else if (step.id === 'skate') {
        title = 'Вечер у катка';
        goal = 'Катайтесь вместе ❤️';
      }

      const subquests = [];
      for (let i = 0; i < steps.length; i++) {
        if (i === cur) continue;
        subquests.push({
          text: steps[i].text,
          state: prog.done[i] ? 'done' : 'todo'
        });
      }

      return { title: title, goal: goal, subquests: subquests };
    }
  };

  N.quests = {
    episode1: episode1,
    get: function (id) {
      return id === 'episode1' ? episode1 : null;
    },
    // Текущий квест для трекера по миру и сохранению (эпизод 1 — глава test).
    quest: function (world, story) {
      if (!world || !world.chapter || world.chapter.id !== 'test') return null;
      return episode1.quest(world, story);
    }
  };
})();
