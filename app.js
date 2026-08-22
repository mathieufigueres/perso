// Simulated demo flow: a missed lead gets an auto-reply within minutes.
// Entirely client-side — no real messages are sent. See /specs/demo-flow.md.

const DEMO_SCRIPT = [
    { type: 'lead', delay: 200, meta: '2:14 PM · Missed call', text: '(Call from a new number, unanswered)' },
    { type: 'system', delay: 900, meta: '', text: 'SpaResponder detects the missed call…' },
    { type: 'reply', delay: 1400, meta: '2:15 PM · SpaResponder', text: "Hi! Sorry we missed your call — this is Bloom Med Spa. What can we help you with today?" },
    { type: 'lead', delay: 2200, meta: '2:17 PM', text: "Hi! I was calling about Botox pricing, do you have anything open this week?" },
    { type: 'reply', delay: 3000, meta: '2:18 PM · SpaResponder', text: "We do! We have an opening Thursday at 2pm or Friday at 11am. Want me to book one for you?" },
    { type: 'lead', delay: 3800, meta: '2:19 PM', text: "Friday at 11am works great!" },
    { type: 'system', delay: 4500, meta: '', text: '✓ Booked — lead converted in 5 minutes' },
];

const runBtn = document.getElementById('run-demo');
const timeline = document.getElementById('timeline');

function renderEntry(entry) {
    const el = document.createElement('div');
    el.className = `timeline-entry ${entry.type}`;

    if (entry.meta) {
        const meta = document.createElement('div');
        meta.className = 'meta';
        meta.textContent = entry.meta;
        el.appendChild(meta);
    }

    const text = document.createElement('div');
    text.textContent = entry.text;
    el.appendChild(text);

    timeline.appendChild(el);
    el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function runDemo() {
    runBtn.disabled = true;
    runBtn.textContent = 'Playing…';
    timeline.innerHTML = '';

    let cumulativeDelay = 0;
    DEMO_SCRIPT.forEach((entry) => {
        cumulativeDelay += entry.delay;
        setTimeout(() => renderEntry(entry), cumulativeDelay);
    });

    setTimeout(() => {
        runBtn.disabled = false;
        runBtn.textContent = 'Run it again';
    }, cumulativeDelay + 400);
}

runBtn.addEventListener('click', runDemo);
