/**
 * AuraLife Dashboard Controller.
 * Handles AJAX metric logging, journal entry savings, SVG chart redrawing, and progress ring updates.
 */

document.addEventListener('DOMContentLoaded', () => {
    // 1. Chart Tabs Switcher
    const tabs = document.querySelectorAll('.chart-tab');
    const chartWrappers = document.querySelectorAll('.chart-wrapper');

    tabs.forEach(tab => {
        tab.addEventListener('click', () => {
            tabs.forEach(t => t.classList.remove('active'));
            chartWrappers.forEach(cw => cw.classList.remove('active'));

            tab.classList.add('active');
            const targetChart = document.getElementById(`chart-${tab.dataset.chart}`);
            if (targetChart) {
                targetChart.classList.add('active');
            }
        });
    });

    // Helper to get CSRF Token if present in cookie (Django fallback for ajax)
    function getCookie(name) {
        let cookieValue = null;
        if (document.cookie && document.cookie !== '') {
            const cookies = document.cookie.split(';');
            for (let i = 0; i < cookies.length; i++) {
                const cookie = cookies[i].trim();
                if (cookie.substring(0, name.length + 1) === (name + '=')) {
                    cookieValue = decodeURIComponent(cookie.substring(name.length + 1));
                    break;
                }
            }
        }
        return cookieValue;
    }

    // 2. Score Circle Progress Ring Updater
    function updateScoreRing(score) {
        const ring = document.getElementById('score-ring');
        const scoreDisplay = document.getElementById('score-number');
        if (!ring || !scoreDisplay) return;

        // Formula: 440 circumference - (score % of 440)
        const circumference = 440;
        const offset = circumference - (score / 100) * circumference;
        
        ring.style.strokeDashoffset = offset;
        scoreDisplay.textContent = score;
    }

    // 3. UI Update after Logging Metrics
    function updateUI(data) {
        // Update today's values displayed in UI
        const today = data.today_metrics;
        document.getElementById('logged-mood-val').textContent = `${today.mood}/10`;
        document.getElementById('logged-water-val').textContent = `${today.water} ml`;
        document.getElementById('logged-sleep-val').textContent = `${today.sleep} hours`;
        document.getElementById('logged-activity-val').textContent = `${today.activity} mins`;

        // Update Aura Score
        updateScoreRing(data.aura_score);

        // Update Risk Indicator
        const dot = document.getElementById('risk-dot');
        const text = document.getElementById('risk-text');
        const reasonsList = document.getElementById('risk-reasons');

        if (dot && text && reasonsList) {
            // Remove previous classes
            dot.className = 'pulse-dot ' + data.risk.color;
            text.className = 'risk-title ' + data.risk.color + '-text';
            text.textContent = data.risk.level;

            // Redraw reasons
            reasonsList.innerHTML = '';
            data.risk.reasons.forEach(reason => {
                const li = document.createElement('li');
                li.textContent = reason;
                reasonsList.appendChild(li);
            });
        }

        // Redraw SVG charts
        redrawCharts(data.analytics);

        // Redraw Smart Insights list
        updateInsightsList(data.insights);
    }

    // 4. Redraw SVG Charts dynamically
    function redrawCharts(analytics) {
        // Redraw Mood Line
        const moodPath = document.getElementById('mood-path');
        const moodDots = document.getElementById('mood-dots');
        if (moodPath && moodDots) {
            moodPath.setAttribute('d', analytics.mood_svg_path);
            
            // Re-render dots
            moodDots.innerHTML = '';
            analytics.mood_points.forEach(pt => {
                const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
                circle.setAttribute('cx', pt.x);
                circle.setAttribute('cy', pt.y);
                circle.setAttribute('r', '6');
                circle.setAttribute('fill', 'var(--primary)');
                circle.setAttribute('stroke', 'var(--bg-card)');
                circle.setAttribute('stroke-width', '2');
                circle.className.baseVal = 'chart-point';
                
                const title = document.createElementNS('http://www.w3.org/2000/svg', 'title');
                title.textContent = `Mood: ${pt.val}`;
                circle.appendChild(title);
                moodDots.appendChild(circle);
            });
        }

        // Helper to redraw rectangular bar groups
        function redrawBars(groupId, barsData, colorVar) {
            const group = document.getElementById(groupId);
            if (!group) return;
            group.innerHTML = '';
            barsData.forEach(bar => {
                const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
                rect.setAttribute('x', bar.x);
                rect.setAttribute('y', bar.y);
                rect.setAttribute('width', '30');
                rect.setAttribute('height', bar.height);
                rect.setAttribute('rx', '4');
                rect.setAttribute('fill', colorVar);
                rect.className.baseVal = 'chart-bar';

                const title = document.createElementNS('http://www.w3.org/2000/svg', 'title');
                title.textContent = `${bar.value}`;
                rect.appendChild(title);
                group.appendChild(rect);
            });
        }

        redrawBars('water-bars-group', analytics.water_bars, 'var(--info)');
        redrawBars('sleep-bars-group', analytics.sleep_bars, 'var(--secondary)');
        redrawBars('activity-bars-group', analytics.activity_bars, 'var(--warning)');
    }

    // 5. Update Insights recommendation list
    function updateInsightsList(insights) {
        const list = document.getElementById('insights-list');
        if (!list) return;
        list.innerHTML = '';

        if (insights.length === 0) {
            list.innerHTML = '<p class="text-muted small">No insights generated yet.</p>';
            return;
        }

        insights.forEach(insight => {
            let icon = '💡';
            if (insight.category === 'sleep') icon = '💤';
            else if (insight.category === 'water') icon = '💧';
            else if (insight.category === 'mood') icon = '🧠';
            else if (insight.category === 'activity') icon = '🏃';

            const item = document.createElement('div');
            item.className = `insight-item ${insight.impact}-impact`;
            item.innerHTML = `
                <div class="insight-icon">${icon}</div>
                <div class="insight-content">
                    <h4 class="insight-title">${insight.title}</h4>
                    <p class="insight-desc">${insight.description}</p>
                </div>
            `;
            list.appendChild(item);
        });
    }

    // 6. Send Log AJAX POST request
    function postMetric(type, val) {
        fetch('/api/log/', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-CSRFToken': getCookie('csrftoken')
            },
            body: JSON.stringify({ metric_type: type, value: val })
        })
        .then(res => res.json())
        .then(data => {
            if (data.status === 'success') {
                updateUI(data);
            } else {
                alert(`Error logging metric: ${data.error}`);
            }
        })
        .catch(err => {
            console.error('Logging failed:', err);
        });
    }

    // Bind log buttons
    // Mood
    const btnMood = document.getElementById('btn-log-mood');
    const moodSlider = document.getElementById('mood-slider');
    if (btnMood && moodSlider) {
        btnMood.addEventListener('click', () => {
            postMetric('mood', moodSlider.value);
        });
        moodSlider.addEventListener('input', () => {
            document.getElementById('logged-mood-val').textContent = `${moodSlider.value}/10 (draft)`;
        });
    }

    // Water quick buttons
    document.querySelectorAll('.log-water-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const amt = parseFloat(btn.dataset.value);
            postMetric('water', amt);
        });
    });

    // Sleep
    const btnSleep = document.getElementById('btn-log-sleep');
    const sleepInput = document.getElementById('sleep-input');
    if (btnSleep && sleepInput) {
        btnSleep.addEventListener('click', () => {
            const val = parseFloat(sleepInput.value);
            if (isNaN(val) || val < 0 || val > 24) {
                alert("Please enter a valid sleep duration (0-24 hours).");
                return;
            }
            postMetric('sleep', val);
            sleepInput.value = '';
        });
    }

    // Activity
    const btnActivity = document.getElementById('btn-log-activity');
    const activityInput = document.getElementById('activity-input');
    if (btnActivity && activityInput) {
        btnActivity.addEventListener('click', () => {
            const val = parseFloat(activityInput.value);
            if (isNaN(val) || val < 0 || val > 300) {
                alert("Please enter valid exercise minutes (0-300).");
                return;
            }
            postMetric('activity', val);
            activityInput.value = '';
        });
    }

    // 7. Save Journal Reflection
    const btnJournal = document.getElementById('btn-save-journal');
    const journalInput = document.getElementById('journal-input');
    const journalList = document.getElementById('journal-list');

    if (btnJournal && journalInput && journalList) {
        btnJournal.addEventListener('click', () => {
            const text = journalInput.value.trim();
            if (!text) {
                alert("Please write reflections before saving.");
                return;
            }

            fetch('/api/journal/', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRFToken': getCookie('csrftoken')
                },
                body: JSON.stringify({ content: text })
            })
            .then(res => res.json())
            .then(data => {
                if (data.status === 'success') {
                    // Clear text area
                    journalInput.value = '';

                    // Remove empty-text placeholder if present
                    const emptyText = journalList.querySelector('.empty-text');
                    if (emptyText) emptyText.remove();

                    // Prepend new journal item
                    const item = document.createElement('div');
                    item.className = 'journal-item';
                    item.innerHTML = `
                        <div class="journal-meta">
                            <span class="sentiment-badge ${data.journal.sentiment}">${data.journal.sentiment}</span>
                            <small class="text-muted">${data.journal.timestamp}</small>
                        </div>
                        <p class="journal-text">${data.journal.content}</p>
                    `;
                    
                    // Insert at beginning
                    journalList.insertBefore(item, journalList.firstChild);
                } else {
                    alert(`Error saving journal: ${data.error}`);
                }
            })
            .catch(err => {
                console.error('Journal failed:', err);
            });
        });
    }
});
