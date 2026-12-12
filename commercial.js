const aqReduced = matchMedia('(prefers-reduced-motion: reduce)');
const aqMenu = document.querySelector('.menu');
const aqNav = document.querySelector('#navigation');
const aqCompactMenu = matchMedia('(max-width: 700px)');
function toggleAquaMenu(open) {
  aqNav.classList.toggle('open', open);
  aqNav.inert = aqCompactMenu.matches && !open;
  aqMenu.setAttribute('aria-expanded', String(open));
  aqMenu.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
}
aqMenu.addEventListener('click', event => {
  const open = aqMenu.getAttribute('aria-expanded') === 'false';
  toggleAquaMenu(open);
  if (open && event.detail === 0) aqNav.querySelector('a').focus({preventScroll:true});
});
aqCompactMenu.addEventListener('change', () => toggleAquaMenu(false));
document.addEventListener('click', event => {
  if (!event.target.closest('.menu, #navigation')) toggleAquaMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && aqNav.classList.contains('open')) {
    toggleAquaMenu(false);
    aqMenu.focus();
  }
});
toggleAquaMenu(false);
document.body.classList.add('aq-enhanced');

const aqCalculator = document.querySelector('#aq-calculator');
const aqBooking = document.querySelector('#aq-booking');
const aqForm = aqCalculator || aqBooking;

if (aqForm) {
  aqForm.hidden = false;
  const {plan, vehicle} = aqForm.elements;
  const extras = [...aqForm.querySelectorAll('input[name="extra"]')];
  const params = new URLSearchParams(location.search);
  const money = amount => new Intl.NumberFormat('ru-RU').format(amount) + ' ₽';
  const factorLabel = amount => new Intl.NumberFormat('ru-RU').format(amount);
  const setOption = (select, value) => {
    if ([...select.options].some(option => option.value === value)) select.value = value;
  };
  function applySelection() {
    setOption(plan, params.get('plan'));
    setOption(vehicle, params.get('vehicle'));
    for (const extra of extras) extra.checked = params.getAll('extra').includes(extra.value);
  }
  function quote() {
    const option = plan.selectedOptions[0];
    const base = Number(option.dataset.price);
    const factor = Number(vehicle.selectedOptions[0].dataset.factor) / 100;
    const included = option.dataset.includes.split(' ');
    for (const extra of extras) {
      extra.disabled = included.includes(extra.value);
      const label = extra.closest('label');
      label.querySelector('[data-extra-note]').textContent = extra.disabled ? 'Входит в программу' : '';
      label.querySelector('strong').hidden = extra.disabled;
    }
    const selected = extras.filter(input => input.checked && !input.disabled);
    const additions = selected.reduce((sum, extra) => sum + Number(extra.dataset.price), 0);
    const total = Math.round(base * factor) + additions;
    if (aqBooking) document.querySelector('#booking-total').value = money(total);
    return {base, factor, additions, selected, total};
  }
  applySelection();

  if (aqCalculator) {
    const output = document.querySelector('#aq-total');
    const formula = document.querySelector('#aq-formula');
    const bookingLink = document.querySelector('.aq-estimate .btn');
    let animation;
    function updateEstimate() {
      const {base, factor, additions, selected, total} = quote();
      const value = money(total);
      if (output.value !== value) {
        output.value = value;
        animation?.cancel();
        if (!aqReduced.matches) animation = output.animate([{opacity:.55},{opacity:1}], {duration:230});
      }
      formula.textContent = money(base) + ' × ' + factorLabel(factor) + (additions ? ' + ' + money(additions) : '');
      const query = new URLSearchParams({plan:plan.value, vehicle:vehicle.value});
      selected.forEach(extra => query.append('extra', extra.value));
      bookingLink.href = 'booking.html?' + query.toString();
    }
    aqForm.addEventListener('change', updateEstimate);
    aqForm.addEventListener('submit', event => event.preventDefault());
    window.addEventListener('pageshow', updateEstimate);
    updateEstimate();
  } else {
    const steps = [...aqForm.querySelectorAll('[data-aq-step]')];
    const stepLabel = document.querySelector('#aq-step');
    const error = document.querySelector('#aq-form-error');
    const back = aqForm.querySelector('[data-aq-back]');
    const next = aqForm.querySelector('[data-aq-next]');
    const stepNames = ['Программа','Время','Проверка'];
    const nextLabels = ['Далее','К проверке','Завершить демозапись','Начать заново'];
    let step = 0;
    let animation;
    aqForm.noValidate = true;
    const firstTime = aqForm.querySelector('[name="time"]');
    function clearError() {
      error.textContent = '';
      firstTime.removeAttribute('aria-invalid');
      firstTime.removeAttribute('aria-describedby');
    }
    function renderSummary(index) {
      const {total, selected} = quote();
      const labels = selected.map(extra => extra.closest('label').querySelector('span').textContent.trim());
      const values = [
        ['Программа', plan.selectedOptions[0].text],
        ['Класс', vehicle.selectedOptions[0].text],
        ['Дополнения', labels.length ? labels.join(', ') : 'Без дополнительных процедур'],
        ['Время', aqForm.elements.day.value + ' · ' + aqForm.elements.time.value],
        ['Демоцена', money(total)],
      ];
      const list = steps[index].querySelector('dl');
      list.replaceChildren(...values.flatMap(([label, value]) => {
        const dt = document.createElement('dt');
        const dd = document.createElement('dd');
        dt.textContent = label;
        dd.textContent = value;
        return [dt, dd];
      }));
    }
    function goTo(index) {
      animation?.cancel();
      clearError();
      if (index >= 2) renderSummary(index);
      const direction = index > step ? 1 : -1;
      step = index;
      aqForm.style.setProperty('--step', Math.min(3, index + 1));
      steps.forEach((panel, i) => { panel.hidden = panel.inert = i !== index; });
      stepLabel.textContent = index === 3 ? 'Выбор завершён' : 'Шаг ' + (index + 1) + ' из 3 · ' + stepNames[index];
      back.hidden = index === 0 || index === 3;
      next.firstChild.textContent = nextLabels[index] + ' ';
      next.querySelector('span').textContent = index < 2 ? '→' : index === 2 ? '↗' : '↻';
      const heading = steps[index].querySelector('h2');
      heading.focus({preventScroll:true});
      if (matchMedia('(max-width:760px)').matches) {
        stepLabel.scrollIntoView({block:'start', behavior:aqReduced.matches ? 'instant' : 'smooth'});
      } else {
        heading.scrollIntoView({block:'nearest'});
      }
      if (!aqReduced.matches) animation = steps[index].animate(
        [{opacity:.4, transform:'translateX(' + 8 * direction + 'px)'},{opacity:1,transform:'none'}],
        {duration:320,easing:'cubic-bezier(.22,.68,.15,1)'});
    }
    aqForm.addEventListener('change', () => { quote(); clearError(); });
    back.addEventListener('click', () => goTo(step - 1));
    aqForm.addEventListener('submit', event => {
      event.preventDefault();
      if (step === 1 && !aqForm.elements.time.value) {
        error.textContent = 'Выберите время визита.';
        firstTime.setAttribute('aria-invalid', 'true');
        firstTime.setAttribute('aria-describedby', 'aq-form-error');
        firstTime.focus();
      } else if (step === 3) {
        aqForm.reset();
        applySelection();
        quote();
        goTo(0);
      } else {
        goTo(step + 1);
      }
    });
    quote();
  }
}

