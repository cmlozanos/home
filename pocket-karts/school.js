(() => {
  'use strict';

  const pick = list => list[Math.floor(Math.random() * list.length)];
  function shuffle(list) {
    const copy = [...list];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function open(panel, mode, level, round, resume, exit) {
    const card = document.createElement('section');
    card.className = 'ks-card';
    card.innerHTML = `
      <div class="ks-bar"><span>Tramo ${round} / 3</span><i></i><button type="button">Salir</button></div>
      <div class="ks-task" aria-live="polite">
        <div class="ks-instruction"></div>
        <div class="ks-prompt"></div>
      </div>
      <div class="ks-options"></div>`;
    const instruction = card.querySelector('.ks-instruction');
    const prompt = card.querySelector('.ks-prompt');
    const options = card.querySelector('.ks-options');
    const active = () => !panel.hidden && card.parentNode === panel;
    function finish(callback) {
      if (!active()) return;
      panel.hidden = true;
      panel.replaceChildren();
      callback();
    }
    card.querySelector('button').onclick = () => finish(exit);
    panel.replaceChildren(card);
    panel.hidden = false;

    function choice(label, action) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = label;
      button.onclick = () => {
        if (active() && button.parentNode === options) action(button);
      };
      options.append(button);
      return button;
    }

    function letters() {
      const tracks = [['gas', 'sol', 'luz'], ['meta', 'ruta', 'giro'], ['pista', 'curva', 'motor']];
      const word = tracks[level][round - 1];
      let next = 0;
      instruction.textContent = 'Recoge las letras en orden';
      const collected = document.createElement('span');
      const remaining = document.createElement('span');
      prompt.append(collected, remaining);
      remaining.textContent = word;
      for (const letter of shuffle(word)) {
        choice(letter, button => {
          if (letter !== word[next]) {
            instruction.textContent = `Busca la ${word[next]}`;
            return;
          }
          button.disabled = true;
          next++;
          if (next === word.length) return finish(resume);
          instruction.textContent = 'Recoge las letras en orden';
          collected.textContent = word.slice(0, next);
          remaining.textContent = word.slice(next);
        });
      }
    }

    function words(previous = []) {
      const pool = shuffle(window.LearningWords.filter(item =>
        !previous.some(old => old.id === item.id)));
      const target = pool.find(item => item.word.length === level + 3);
      const pictures = [target];
      for (const item of pool) {
        if (pictures.length === 3) break;
        if (!pictures.some(other => other.id === item.id || other.word === item.word ||
          other.groups.some(group => item.groups.includes(group)))) pictures.push(item);
      }
      instruction.textContent = previous.length ? 'Prueba otra palabra' : 'Elige el dibujo';
      prompt.textContent = target.word;
      options.replaceChildren();
      for (const item of shuffle(pictures)) {
        const image = new Image();
        image.alt = item.word;
        image.src = `reading-images/${item.id}.png`;
        choice('', () => item === target ? finish(resume) : words(pictures)).append(image);
      }
    }

    function math() {
      const limit = [5, 7, 9][level];
      const total = 1 + Math.floor(Math.random() * limit);
      const part = Math.floor(Math.random() * (total + 1));
      const subtract = level > 0 && (round === 2 || (level === 2 && round === 3));
      const answer = subtract ? total - part : total;
      instruction.textContent = '¿Qué número falta?';
      prompt.textContent = subtract ? `${total} − ${part} = ?` : `${total - part} + ${part} = ?`;
      const others = shuffle(Array.from({length: limit + 1}, (_, i) => i).filter(n => n !== answer));
      for (const n of shuffle([answer, ...others.slice(0, 2 + level)])) {
        choice(n, () => {
          if (n === answer) return finish(resume);
          instruction.textContent = 'Vuelve a calcular';
        });
      }
    }

    function memory() {
      const signs = ['←', '↑', '→'];
      const route = Array.from({length: level + 2}, () => pick(signs));
      let next = 0;
      function show() {
        next = 0;
        prompt.textContent = route.join(' ');
        options.replaceChildren();
        choice('¡Listo!', () => {
          instruction.textContent = 'Repite las señales';
          prompt.textContent = route.map(() => '·').join(' ');
          options.replaceChildren();
          for (const sign of signs) {
            choice(sign, () => {
              if (sign !== route[next]) {
                instruction.textContent = 'Mira de nuevo';
                return show();
              }
              if (++next === route.length) return finish(resume);
              prompt.textContent = route.map((s, i) => i < next ? s : '·').join(' ');
            });
          }
          options.firstChild.focus({preventScroll: true});
        });
        options.firstChild.focus({preventScroll: true});
      }
      instruction.textContent = 'Recuerda las señales';
      show();
    }

    if (mode === 'words') {
      const credit = document.createElement('small');
      credit.textContent = 'Sergio Palao · ARASAAC · Gobierno de Aragón · CC BY-NC-SA 4.0';
      card.append(credit);
      words();
    } else if (mode === 'letters') letters();
    else if (mode === 'math') math();
    else memory();
    options.firstChild.focus({preventScroll: true});
  }

  window.KartSchool = {open};
})();
