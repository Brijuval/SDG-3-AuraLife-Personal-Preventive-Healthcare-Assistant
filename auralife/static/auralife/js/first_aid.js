/**
 * AuraLife First Aid Decision Wizard.
 * Implements interactive decision trees for five emergency situations:
 * - CPR, Choking, Severe Bleeding, Burns, and Heat Stroke.
 */

document.addEventListener('DOMContentLoaded', () => {

    // ==========================================
    // 1. DECISION TREES DATABASE
    // ==========================================
    const wizardTrees = {
        cpr: {
            title: "Adult CPR Wizard",
            start: "q1",
            nodes: {
                q1: {
                    question: "Is the patient conscious and responsive (reacts to tapping/shouting)?",
                    options: [
                        { text: "Yes, responsive", next: "result_responsive" },
                        { text: "No, unresponsive", next: "q2" }
                    ]
                },
                q2: {
                    question: "Open the airway. Is the patient breathing normally?",
                    options: [
                        { text: "Yes, breathing normally", next: "result_recovery" },
                        { text: "No, gasping or not breathing", next: "result_perform_cpr" }
                    ]
                }
            },
            results: {
                result_responsive: {
                    title: "Monitor & Reassure",
                    severity: "info",
                    severity_text: "Observation Needed",
                    steps: [
                        "Keep the patient calm and comfortable.",
                        "Check for secondary injuries (cuts, bleeding, fractures).",
                        "Monitor their consciousness and breathing closely.",
                        "Seek medical evaluation if symptoms persist or deteriorate."
                    ]
                },
                result_recovery: {
                    title: "Recovery Position",
                    severity: "moderate",
                    severity_text: "Urgent Action",
                    steps: [
                        "Place the patient in the Recovery Position (roll them onto their side, head tilted back slightly to keep airway open, top leg bent at right angle).",
                        "Call emergency services (911/112) to describe the situation.",
                        "Continuously verify they are still breathing until paramedics arrive.",
                        "Keep them warm and do not leave them unattended."
                    ]
                },
                result_perform_cpr: {
                    title: "Perform CPR Immediately",
                    severity: "critical",
                    severity_text: "Critical Emergency",
                    steps: [
                        "Shout for help. Immediately call 911 or ask someone nearby to do it and fetch an AED.",
                        "Place the heel of one hand in the center of the chest, and the other hand on top, interlocking fingers.",
                        "Compress the chest hard and fast (100 to 120 compressions per minute, 2 to 2.4 inches deep). Maintain the rhythm of the song 'Stayin' Alive'.",
                        "If trained: perform 30 chest compressions, then deliver 2 rescue breaths. Otherwise: perform Hands-Only CPR (continuous compressions).",
                        "Continue compressions until the AED arrives, medical personnel take over, or the patient starts showing signs of life."
                    ]
                }
            }
        },
        choking: {
            title: "Choking Emergency Wizard",
            start: "q1",
            nodes: {
                q1: {
                    question: "Is the choking patient able to cough, speak, or breathe?",
                    options: [
                        { text: "Yes (mild choking)", next: "result_cough" },
                        { text: "No (severe choking)", next: "q2" }
                    ]
                },
                q2: {
                    question: "Is the patient conscious?",
                    options: [
                        { text: "Yes, conscious", next: "result_heimlich" },
                        { text: "No, unconscious", next: "result_unconscious_cpr" }
                    ]
                }
            },
            results: {
                result_cough: {
                    title: "Encourage Coughing",
                    severity: "info",
                    severity_text: "Mild Choking",
                    steps: [
                        "Do not interfere or perform back blows. A strong cough is the most effective way to clear the airway.",
                        "Stand by the patient and encourage them to keep coughing.",
                        "Monitor them closely for signs of severe choking (inability to breathe or speak)."
                    ]
                },
                result_heimlich: {
                    title: "Abdominal Thrusts (Heimlich)",
                    severity: "critical",
                    severity_text: "Severe Emergency",
                    steps: [
                        "Stand behind the patient. Wrap your arms around their waist. Bend the patient forward slightly.",
                        "Give up to 5 sharp back blows between their shoulder blades with the heel of your hand.",
                        "If the object is still stuck: make a fist with one hand, place it just above the patient's navel, and grasp it with your other hand.",
                        "Give up to 5 quick, upward and inward abdominal thrusts.",
                        "Alternate between 5 back blows and 5 abdominal thrusts until the blockage clears or they lose consciousness."
                    ]
                },
                result_unconscious_cpr: {
                    title: "Lay Down & Start CPR",
                    severity: "critical",
                    severity_text: "Unconscious Choking",
                    steps: [
                        "Carefully lower the patient to the ground onto their back.",
                        "Call 911 immediately.",
                        "Begin chest compressions (30 compressions).",
                        "Before giving rescue breaths, open the mouth and look inside. If you see the object, remove it with your fingers. Do not do a blind finger sweep.",
                        "Attempt 2 rescue breaths, then continue chest compressions."
                    ]
                }
            }
        },
        bleeding: {
            title: "Severe Bleeding Wizard",
            start: "q1",
            nodes: {
                q1: {
                    question: "Is the blood spurting or flowing heavily and continuously?",
                    options: [
                        { text: "Yes, severe bleeding", next: "q2" },
                        { text: "No, minor wound", next: "result_minor_wound" }
                    ]
                },
                q2: {
                    question: "Is there a foreign object embedded in the wound?",
                    options: [
                        { text: "Yes, object embedded", next: "result_embedded_pressure" },
                        { text: "No object in wound", next: "result_direct_pressure" }
                    ]
                }
            },
            results: {
                result_minor_wound: {
                    title: "Clean and Dress Wound",
                    severity: "info",
                    severity_text: "Minor Injury",
                    steps: [
                        "Wash the wound under cool running water for 5 minutes.",
                        "Apply a layer of antiseptic cream or petroleum jelly.",
                        "Cover the wound with a sterile plaster or non-stick dressing.",
                        "Watch for signs of infection (redness, pus, swelling) over the next few days."
                    ]
                },
                result_embedded_pressure: {
                    title: "Pressure Around Object",
                    severity: "critical",
                    severity_text: "Severe Bleeding",
                    steps: [
                        "Do NOT remove the embedded object; doing so may cause catastrophic blood loss.",
                        "Apply direct pressure to the skin *around* the object, compressing the edges of the wound together.",
                        "Drape sterile gauze pads or clean cloths around the object to build up padding around it.",
                        "Bandage over the padding without pressing directly down on the object.",
                        "Call 911 immediately."
                    ]
                },
                result_direct_pressure: {
                    title: "Direct Pressure & Elevation",
                    severity: "critical",
                    severity_text: "Severe Bleeding",
                    steps: [
                        "Apply direct pressure to the wound with a clean sterile dressing, cloth, or even your gloved hand.",
                        "Elevate the injured limb above heart level to help reduce blood flow.",
                        "Secure the dressing firmly with a roller bandage. Ensure it is tight but not stopping arterial circulation.",
                        "If blood seeps through, do not remove the dressing. Put another dressing on top and keep applying pressure.",
                        "Call 911 and keep the patient lying down to prevent shock."
                    ]
                }
            }
        },
        burns: {
            title: "Burns and Scalds Wizard",
            start: "q1",
            nodes: {
                q1: {
                    question: "Is the burn larger than the patient's palm, or located on the face, hands, feet, or groin?",
                    options: [
                        { text: "Yes, large or sensitive", next: "result_severe_burn" },
                        { text: "No, small localized burn", next: "q2" }
                    ]
                },
                q2: {
                    question: "Are there blisters present on the skin?",
                    options: [
                        { text: "Yes, blisters present", next: "result_blistered_burn" },
                        { text: "No blisters, just redness", next: "result_minor_red_burn" }
                    ]
                }
            },
            results: {
                result_severe_burn: {
                    title: "Cool & Call Emergency",
                    severity: "critical",
                    severity_text: "Severe Burn",
                    steps: [
                        "Call 911 immediately.",
                        "Cool the burn under cool (not cold/ice) running tap water for at least 20 minutes.",
                        "Do NOT apply ice, butter, ointments, or sprays, as they trap heat.",
                        "Remove jewelry or tight clothing near the burn, but do not rip away stuck clothing.",
                        "Cover the burn loosely with clean, non-stick plastic wrap or clean dry sheets."
                    ]
                },
                result_blistered_burn: {
                    title: "Cool & Protect Blisters",
                    severity: "moderate",
                    severity_text: "Second Degree Burn",
                    steps: [
                        "Cool the burn immediately under cool running water for 20 minutes.",
                        "Do NOT pop any blisters. Popping blisters increases infection risk.",
                        "Gently pat dry with a clean cloth. Cover loosely with a sterile, non-stick bandage.",
                        "Seek medical advice if the blisters cover a large area or look infected."
                    ]
                },
                result_minor_red_burn: {
                    title: "Cool & Moisturize",
                    severity: "info",
                    severity_text: "First Degree Burn",
                    steps: [
                        "Hold the burned area under cool running water for at least 10 minutes.",
                        "Apply aloe vera gel or a gentle water-based lotion after cooling is complete.",
                        "Take over-the-counter pain medication (ibuprofen/paracetamol) if needed.",
                        "Avoid sun exposure on the area while it heals."
                    ]
                }
            }
        },
        heatstroke: {
            title: "Heat Stroke Assessment Wizard",
            start: "q1",
            nodes: {
                q1: {
                    question: "Is the patient showing signs of confusion, seizures, slurred speech, or loss of consciousness?",
                    options: [
                        { text: "Yes (Severe Heat Stroke)", next: "result_heat_stroke" },
                        { text: "No (Heat Exhaustion)", next: "result_heat_exhaustion" }
                    ]
                }
            },
            results: {
                result_heat_stroke: {
                    title: "Active Cooling & 911 Dial",
                    severity: "critical",
                    severity_text: "Life Threatening",
                    steps: [
                        "Call 911 immediately. Heat stroke is a medical emergency that can damage organs.",
                        "Move the patient to a cool, shaded area or air-conditioned room.",
                        "Cool them down actively: spray them with cold water, fan them, or place ice packs/cool wet cloths on their neck, armpits, and groin.",
                        "Do NOT try to give them fluids if they are confused or unconscious, as it poses a choking risk."
                    ]
                },
                result_heat_exhaustion: {
                    title: "Cool Down & Hydrate",
                    severity: "moderate",
                    severity_text: "Heat Exhaustion",
                    steps: [
                        "Move the patient out of the heat into a cool, shaded environment.",
                        "Loosen or remove excess clothing.",
                        "Have them sip cool water or an electrolyte sports drink. Do NOT gulp.",
                        "Apply cool, wet cloths to their skin. Fan them gently.",
                        "If symptoms do not improve after 30 minutes, or if they vomit, call 911."
                    ]
                }
            }
        }
    };

    // ==========================================
    // 2. WIZARD INTERACTIVE FLOW
    // ==========================================
    let activeTopic = 'cpr';
    let currentNodeId = 'q1';

    const wizardStepCard = document.getElementById('wizard-step-card');
    const wizardQuestion = document.getElementById('wizard-question');
    const wizardOptions = document.getElementById('wizard-options');

    const wizardResultCard = document.getElementById('wizard-result-card');
    const resultSeverity = document.getElementById('result-severity');
    const resultTitle = document.getElementById('result-title');
    const resultStepsList = document.getElementById('result-steps-list');

    const btnRestart = document.getElementById('btn-restart-wizard');
    const topicButtons = document.querySelectorAll('.topic-btn');

    function startWizard(topic) {
        activeTopic = topic;
        currentNodeId = wizardTrees[topic].start;
        
        // Switch views
        wizardStepCard.classList.remove('hidden');
        wizardResultCard.classList.add('hidden');
        
        renderNode();
    }

    function renderNode() {
        const tree = wizardTrees[activeTopic];
        const node = tree.nodes[currentNodeId];
        
        wizardQuestion.textContent = node.question;
        wizardOptions.innerHTML = '';

        node.options.forEach(opt => {
            const btn = document.createElement('button');
            btn.className = 'wizard-option-btn';
            btn.textContent = opt.text;
            btn.addEventListener('click', () => {
                handleSelection(opt.next);
            });
            wizardOptions.appendChild(btn);
        });
    }

    function handleSelection(next) {
        const tree = wizardTrees[activeTopic];
        
        if (tree.nodes[next]) {
            // Move to next question node
            currentNodeId = next;
            renderNode();
        } else if (tree.results[next]) {
            // Show result card
            showResult(tree.results[next]);
        }
    }

    function showResult(res) {
        wizardStepCard.classList.add('hidden');
        wizardResultCard.classList.remove('hidden');

        // Set classes and text
        resultSeverity.className = `severity-badge ${res.severity}`;
        resultSeverity.textContent = res.severity_text;
        resultTitle.textContent = res.title;

        // Render step points
        resultStepsList.innerHTML = '';
        res.steps.forEach(step => {
            const li = document.createElement('li');
            li.textContent = step;
            resultStepsList.appendChild(li);
        });
    }

    // Bind restart button
    btnRestart.addEventListener('click', () => {
        startWizard(activeTopic);
    });

    // Bind topic selectors
    topicButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            topicButtons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            startWizard(btn.dataset.topic);
        });
    });

    // Initialize CPR wizard
    startWizard('cpr');


    // ==========================================
    // 3. SEARCH MECHANISM
    // ==========================================
    const searchInput = document.getElementById('first-aid-search');
    
    if (searchInput) {
        searchInput.addEventListener('input', () => {
            const query = searchInput.value.toLowerCase().trim();
            if (!query) {
                // Restore default badges state
                document.querySelectorAll('.topic-btn').forEach(btn => {
                    if (btn.dataset.topic === activeTopic) btn.classList.add('active');
                    else btn.classList.remove('active');
                });
                return;
            }

            // Simple matching check to activate the badge corresponding to search
            for (const [key, val] of Object.entries(wizardTrees)) {
                if (key.includes(query) || val.title.toLowerCase().includes(query)) {
                    // Activate corresponding topic button
                    topicButtons.forEach(b => {
                        if (b.dataset.topic === key) {
                            b.classList.add('active');
                            startWizard(key);
                        } else {
                            b.classList.remove('active');
                        }
                    });
                    break;
                }
            }
        });
    }
});
