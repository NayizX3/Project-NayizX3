document.addEventListener('DOMContentLoaded', () => {
  // Contact-page interactions are optional because this script is also loaded on index.html.
  const formToggle = document.querySelector('#form-toggle');
  const contactForm = document.querySelector('#contact-form');
  if (formToggle && contactForm) {
    formToggle.addEventListener('click', () => {
      const isExpanded = formToggle.getAttribute('aria-expanded') === 'true';
      formToggle.setAttribute('aria-expanded', String(!isExpanded));
      contactForm.hidden = isExpanded;
      formToggle.textContent = isExpanded ? 'Show contact form' : 'Hide contact form';
    });

    const fields = [
      { input: document.querySelector('#name'), error: document.querySelector('#name-error'), message: 'Please enter your name.' },
      { input: document.querySelector('#email'), error: document.querySelector('#email-error'), message: 'Please enter a valid email address.' },
      { input: document.querySelector('#subject'), error: document.querySelector('#subject-error'), message: 'Please enter a subject.' },
      { input: document.querySelector('#message'), error: document.querySelector('#message-error'), message: 'Please enter your message.' }
    ].filter(({ input, error }) => input && error);
    const sourceInputs = [...document.querySelectorAll('input[name="source"]')];
    const sourceError = document.querySelector('#source-error');

    function setError(input, error, message) {
      input.setAttribute('aria-invalid', String(Boolean(message)));
      error.textContent = message;
      error.classList.toggle('is-visible', Boolean(message));
    }

    fields.forEach(({ input, error, message }) => {
      input.addEventListener('input', () => {
        const fieldMessage = !input.value.trim()
          ? message
          : (input.type === 'email' && !input.validity.valid ? 'Please enter a valid email address.' : '');
        setError(input, error, fieldMessage);
      });
    });

    sourceInputs.forEach((input) => {
      input.addEventListener('change', () => {
        if (sourceInputs.some((option) => option.checked) && sourceError) {
          sourceInputs.forEach((option) => option.removeAttribute('aria-invalid'));
          sourceError.textContent = '';
          sourceError.classList.remove('is-visible');
        }
      });
    });

    contactForm.addEventListener('submit', (event) => {
      let firstInvalid = null;
      fields.forEach(({ input, error, message }) => {
        const fieldMessage = !input.value.trim()
          ? message
          : (input.type === 'email' && !input.validity.valid ? 'Please enter a valid email address.' : '');
        setError(input, error, fieldMessage);
        if (fieldMessage && !firstInvalid) firstInvalid = input;
      });
      if (sourceInputs.length && !sourceInputs.some((option) => option.checked)) {
        sourceInputs.forEach((option) => option.setAttribute('aria-invalid', 'true'));
        if (sourceError) {
          sourceError.textContent = 'Please choose how you heard about me.';
          sourceError.classList.add('is-visible');
        }
        if (!firstInvalid) firstInvalid = sourceInputs[0];
      }
      if (firstInvalid) {
        event.preventDefault();
        firstInvalid.focus();
      }
    });
  }

  // Live fact widget (only present on the about page).
  const factStatus = document.querySelector('#fact-status');
  const factButton = document.querySelector('#fact-button');
  if (factStatus && factButton) {
    async function loadFact() {
      factStatus.textContent = 'Loading a fact…';
      factButton.disabled = true;
      try {
        const response = await fetch('https://api.chucknorris.io/jokes/random');
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const data = await response.json();
        if (!data.value) throw new Error('No fact was returned');
        factStatus.textContent = data.value;
      } catch (error) {
        factStatus.textContent = 'Sorry, the live fact could not be loaded. Please try again.';
        console.error('Fact API error:', error);
      } finally {
        factButton.disabled = false;
      }
    }
    factButton.addEventListener('click', loadFact);
    loadFact();
  }

  // Calendar schedule maintained by the repository owner.
  const calendar = document.querySelector('.calendar-card');
  if (!calendar) return;

  const title = calendar.querySelector('#period-title');
  const viewContainer = calendar.querySelector('#calendar-view');
  const announcement = calendar.querySelector('#calendar-announcement');
  const viewButtons = [...calendar.querySelectorAll('.view-option')];
  const dayFormatter = new Intl.DateTimeFormat(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
  const monthFormatter = new Intl.DateTimeFormat(undefined, { month: 'long', year: 'numeric' });
  const today = new Date();
  let focusedDate = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  let view = 'month';

  const dateKey = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

  // Add or update published schedule events here.
  // Types: streams, collabs, special-events.
  const SCHEDULE_EVENTS = [];

  // Preserve the published daily stream times from the previous schedule.
  for (let offset = -180; offset <= 365; offset += 1) {
    const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() + offset);
    SCHEDULE_EVENTS.push({
      date: dateKey(date),
      time: '4:00 PM',
      title: 'Stream',
      type: 'streams'
    });
  }

  const events = SCHEDULE_EVENTS.filter((item) => item && /^\d{4}-\d{2}-\d{2}$/.test(item.date) && typeof item.title === 'string')
    .map((item) => ({ ...item, time: typeof item.time === 'string' ? item.time : '', type: typeof item.type === 'string' ? item.type : 'streams' }));

  const startOfWeek = (date) => {
    const result = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    result.setDate(result.getDate() - ((result.getDay() + 6) % 7));
    return result;
  };
  const eventsFor = (date) => events.filter((item) => item.date === dateKey(date)).sort((a, b) => (a.time || '').localeCompare(b.time || ''));
  const announce = (message) => { if (announcement) announcement.textContent = message; };

  function renderMonth() {
    const grid = document.createElement('div');
    grid.className = 'calendar-grid month-grid';
    grid.setAttribute('role', 'grid');
    grid.setAttribute('aria-label', monthFormatter.format(focusedDate));
    ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].forEach((label) => {
      const heading = document.createElement('div');
      heading.className = 'month-weekday';
      heading.setAttribute('role', 'columnheader');
      heading.textContent = label;
      grid.append(heading);
    });

    const first = new Date(focusedDate.getFullYear(), focusedDate.getMonth(), 1);
    const gridStart = startOfWeek(first);
    for (let index = 0; index < 42; index += 1) {
      const date = new Date(gridStart.getFullYear(), gridStart.getMonth(), gridStart.getDate() + index);
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'month-day';
      button.setAttribute('aria-label', dayFormatter.format(date));
      if (date.getMonth() !== focusedDate.getMonth()) button.classList.add('outside-month');
      if (dateKey(date) === dateKey(today)) button.classList.add('is-today');
      if (dateKey(date) === dateKey(focusedDate)) button.classList.add('is-selected');
      const number = document.createElement('span');
      number.className = 'month-day-number';
      number.textContent = String(date.getDate());
      button.append(number);
      const dayEvents = eventsFor(date);
      dayEvents.slice(0, 2).forEach((item) => {
        const chip = document.createElement('span');
        chip.className = `calendar-event-chip ${item.type}`;
        chip.textContent = `${item.time ? `${item.time} ` : ''}${item.title}`;
        button.append(chip);
      });
      if (dayEvents.length > 2) {
        const extra = document.createElement('span');
        extra.className = 'calendar-more-events';
        extra.textContent = `+${dayEvents.length - 2} more`;
        button.append(extra);
      }
      button.addEventListener('click', () => {
        focusedDate = new Date(date.getFullYear(), date.getMonth(), date.getDate());
        render();
        announce(`${dayFormatter.format(date)} selected. Choose Day or Week to see its schedule.`);
      });
      grid.append(button);
    }
    viewContainer.replaceChildren(grid);
    title.textContent = monthFormatter.format(focusedDate);
  }

  function makeEventList(date) {
    const list = document.createElement('ul');
    list.className = 'calendar-event-list';
    eventsFor(date).forEach((item) => {
      const row = document.createElement('li');
      row.className = `calendar-event ${item.type}`;
      const time = document.createElement('time');
      time.textContent = item.time || 'All day';
      if (item.time) time.dateTime = item.time;
      const name = document.createElement('span');
      name.textContent = item.title;
      row.append(time, name);
      list.append(row);
    });
    return list;
  }

  function renderDay() {
    const day = document.createElement('section');
    day.className = 'calendar-list-day calendar-day-agenda';
    day.setAttribute('aria-label', `Schedule for ${dayFormatter.format(focusedDate)}`);
    const heading = document.createElement('h3');
    heading.textContent = dayFormatter.format(focusedDate);
    day.append(heading);
    const list = makeEventList(focusedDate);
    if (!list.children.length) {
      const empty = document.createElement('p');
      empty.className = 'calendar-empty';
      empty.textContent = 'Nothing scheduled for this day.';
      day.append(empty);
    } else day.append(list);
    viewContainer.replaceChildren(day);
    title.textContent = dayFormatter.format(focusedDate);
  }

  function renderWeek() {
    const grid = document.createElement('div');
    grid.className = 'calendar-list-view week-list-view';
    grid.setAttribute('aria-label', 'Schedule for this week');
    const start = startOfWeek(focusedDate);
    for (let index = 0; index < 7; index += 1) {
      const date = new Date(start.getFullYear(), start.getMonth(), start.getDate() + index);
      const day = document.createElement('section');
      day.className = 'calendar-list-day';
      if (dateKey(date) === dateKey(today)) day.classList.add('is-today');
      const selectDay = document.createElement('button');
      selectDay.type = 'button';
      selectDay.className = 'week-day-heading';
      selectDay.textContent = dayFormatter.format(date);
      selectDay.addEventListener('click', () => {
        focusedDate = date;
        view = 'day';
        render();
        announce(`Day view: ${dayFormatter.format(date)}.`);
      });
      day.append(selectDay);
      const list = makeEventList(date);
      if (list.children.length) day.append(list);
      else {
        const empty = document.createElement('p');
        empty.className = 'calendar-empty';
        empty.textContent = 'No times scheduled';
        day.append(empty);
      }
      grid.append(day);
    }
    viewContainer.replaceChildren(grid);
    const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 6);
    const startLabel = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' }).format(start);
    const endLabel = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', year: 'numeric' }).format(end);
    title.textContent = `${startLabel} – ${endLabel}`;
  }

  function render() {
    viewButtons.forEach((button) => {
      const active = button.dataset.view === view;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', String(active));
    });
    if (view === 'month') renderMonth();
    else if (view === 'week') renderWeek();
    else renderDay();
  }

  function shiftPeriod(amount) {
    if (view === 'month') focusedDate = new Date(focusedDate.getFullYear(), focusedDate.getMonth() + amount, 1);
    else if (view === 'week') focusedDate = new Date(focusedDate.getFullYear(), focusedDate.getMonth(), focusedDate.getDate() + amount * 7);
    else focusedDate = new Date(focusedDate.getFullYear(), focusedDate.getMonth(), focusedDate.getDate() + amount);
    render();
    announce(title.textContent);
  }

  calendar.querySelector('#previous-period')?.addEventListener('click', () => shiftPeriod(-1));
  calendar.querySelector('#next-period')?.addEventListener('click', () => shiftPeriod(1));
  calendar.querySelector('#go-today')?.addEventListener('click', () => {
    const now = new Date();
    focusedDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    render();
    announce(`Returned to today, ${dayFormatter.format(focusedDate)}.`);
  });
  viewButtons.forEach((button) => button.addEventListener('click', () => {
    if (!['day', 'week', 'month'].includes(button.dataset.view)) return;
    view = button.dataset.view;
    render();
    announce(`${button.textContent} view selected.`);
  }));

  render();

  const pastStreamsToggle = document.querySelector('#past-streams-toggle');
  const pastStreamsPanel = document.querySelector('#past-streams-panel');
  const pastStreamsFrame = document.querySelector('#past-streams-frame');
  const pastStreamOptions = [...document.querySelectorAll('.past-stream-option')];
  if (pastStreamsToggle && pastStreamsPanel && pastStreamsFrame) {
    const loadPastStream = (videoId) => {
      const parent = window.location.hostname || 'localhost';
      pastStreamsFrame.src = `https://player.twitch.tv/?video=${videoId}&parent=${encodeURIComponent(parent)}&muted=true`;
      pastStreamOptions.forEach((option) => {
        const active = option.dataset.video === videoId;
        option.classList.toggle('is-active', active);
        option.setAttribute('aria-pressed', String(active));
      });
    };

    pastStreamOptions.forEach((option) => {
      option.addEventListener('click', () => loadPastStream(option.dataset.video));
    });

    pastStreamsToggle.addEventListener('click', () => {
      const isExpanded = pastStreamsToggle.getAttribute('aria-expanded') === 'true';
      pastStreamsToggle.setAttribute('aria-expanded', String(!isExpanded));
      pastStreamsPanel.hidden = isExpanded;
      pastStreamsToggle.textContent = isExpanded ? 'Show Past Videos' : 'Hide Past Videos';
      if (!isExpanded && !pastStreamsFrame.src && pastStreamOptions[0]) {
        loadPastStream(pastStreamOptions[0].dataset.video);
      }
    });
  }
});
