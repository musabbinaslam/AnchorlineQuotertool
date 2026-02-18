/* ═══════════════════════════════════════════════════════════
   ANCHOR LINE INSURANCE — AUTO QUOTE FUNNEL (STANDALONE)
   ═══════════════════════════════════════════════════════════ */

// Google Sheet Web App URL (User needs to replace this)
const GOOGLE_SHEET_URL = 'https://script.google.com/macros/s/AKfycbxATqcoBkpZ_1C2wEHFXWcEjEoN7Ffpf5NU3V9KyUHGGxdudMYR4Xvcag7RKzpXsYZpfQ/exec';

// State management
const state = {
  step: 0,
  data: {
    zipCode: '',
    year: '',
    make: '',
    model: '',
    ownership: '',
    primaryUse: '',
    mileage: '',
    coverageLevel: '',
    insuranceHistory: '',
    previousCarrier: '', // NEW FIELD
    driversCount: '',
    gender: '',
    maritalStatus: '',
    education: '',
    occupation: '',
    credit: '',
    homeowner: '',
    accidents: '',
    tickets: '',
    dui: '',
    suspended: '',
    military: '',
    // rentersBundle REMOVED
    currentPremium: '',
    firstName: '',
    lastName: '',
    address: '',
    city: '',
    state: '',
    email: '',
    birthdate: '',
    phone: ''
  },
  makes: [],
  models: [],
  showOtherMake: false
};

// NHTSA API Endpoints
const API_MAKES = 'https://vpic.nhtsa.dot.gov/api/vehicles/GetMakesForVehicleType/car?format=json';
const API_MODELS_BASE = 'https://vpic.nhtsa.dot.gov/api/vehicles/GetModelsForMakeYear/make';

// Popular Makes
const POPULAR_MAKES = [
  'Toyota', 'Ford', 'Chevrolet', 'Honda', 'Nissan', 'Jeep', 'Hyundai', 'Kia', 'GMC', 'Dodge', 'Ram', 'Subaru', 'BMW', 'Mercedes-Benz', 'Volkswagen'
];

// Helper to format vehicle name
function getVehicleName() {
  if (state.data.year && state.data.make && state.data.model) {
    return `${state.data.year} ${state.data.make} ${state.data.model}`.toUpperCase();
  }
  return 'your vehicle';
}

// ─── ERROR DISPLAY ───

function showError(msg) {
  // Remove any existing error
  const existing = document.querySelector('.funnel-error');
  if (existing) existing.remove();

  // Create inline error
  const err = document.createElement('div');
  err.className = 'funnel-error';
  err.innerHTML = `⚠️ ${msg}`;

  // Insert at the top of the funnel content
  const content = document.querySelector('.funnel-content');
  if (content) content.prepend(err);

  // Auto-remove after 4 seconds
  setTimeout(() => {
    if (err.parentNode) err.remove();
  }, 4000);
}

// ─── ACTIONS ───

async function submitToSheet() {
  if (GOOGLE_SHEET_URL === 'REPLACE_WITH_YOUR_WEB_APP_URL' || !GOOGLE_SHEET_URL) {
    console.warn('Google Sheet URL not set. Data not saved to sheet.');
    return;
  }

  try {
    await fetch(GOOGLE_SHEET_URL, {
      method: 'POST',
      mode: 'no-cors', // Important for Google Script
      body: JSON.stringify(state.data)
    });
    console.log('Data sent to sheet');
  } catch (e) {
    console.error('Error sending to sheet', e);
  }
}

async function fetchMakes() {
  if (state.makes.length > 0) return;
  try {
    const res = await fetch(API_MAKES);
    const data = await res.json();
    state.makes = data.Results || [];
  } catch (e) {
    console.error('Failed to fetch makes', e);
  }
}

async function fetchModels(make, year) {
  try {
    const types = ['car', 'truck', 'mpv'];
    const requests = types.map(type =>
      fetch(`${API_MODELS_BASE}/${make}/modelyear/${year}/vehicletype/${type}?format=json`).then(r => r.json())
    );

    const results = await Promise.all(requests);
    let allModels = [];
    results.forEach(data => {
      if (data.Results) allModels = allModels.concat(data.Results);
    });

    state.models = allModels;
    render();
  } catch (e) {
    console.error('Failed to fetch models', e);
  }
}

function setStep(n) {
  state.step = n;
  render();
  window.scrollTo(0, 0);
}

function updateData(key, value) {
  state.data[key] = value;

  if (key === 'zipCode') {
    state.step++;
  } else if (key === 'year') {
    state.step++;
    fetchMakes();
  } else if (key === 'make') {
    state.step++;
    fetchModels(value, state.data.year);
  } else if (key === 'insuranceHistory') {
    if (value === 'Yes') {
      // Go to Previous Carrier step
      state.step = 9; // Adjust step index logic below
      render();
      return;
    } else {
      // Skip Previous Carrier, go to Drivers Count
      state.step = 10; // Adjust step index logic below
      render();
      return;
    }
  } else {
    state.step++;
  }

  render();
  window.scrollTo(0, 0);
}


// ─── RENDERERS ───

function ProgressBar() {
  const totalSteps = 26; // Reduced count (removed renters)
  const progress = Math.min(((state.step + 1) / totalSteps) * 100, 100);
  const locLabel = state.data.zipCode ? `in Zip ${state.data.zipCode}` : 'in your area';

  return `
    <div class="funnel-progress-container">
      <div class="funnel-progress-label">Drivers <span class="highlight-loc">${locLabel}</span> can save up to $610 per year!</div>
      <div class="funnel-progress-bar">
        <div class="funnel-progress-fill" style="width: ${progress}%">
          <div class="funnel-car-icon">🚗</div>
        </div>
      </div>
      <div class="funnel-progress-text">Progress: ${Math.round(progress)}%</div>
    </div>
  `;
}

// 1. Zip
function StepZipCode() {
  return `
    <h2 class="funnel-question">Enter your Zip Code to start</h2>
    <div class="funnel-form-group">
        <input type="text" placeholder="Zip Code" class="funnel-input" id="zipInput" maxlength="5" pattern="[0-9]*" value="${state.data.zipCode || ''}" />
        <button class="funnel-btn-primary" onclick="window.autoQuote.submitZip()">Get Started →</button>
    </div>
    `;
}

// 2. Year
function StepYear() {
  const currentYear = new Date().getFullYear() + 1;
  const years = [];
  for (let y = currentYear; y >= 1995; y--) years.push(y);

  return `
    <h2 class="funnel-question">What is your vehicle year?</h2>
    <div class="funnel-grid-year">
      ${years.map(y => `
        <button class="funnel-btn-year ${state.data.year == y ? 'active' : ''}" onclick="window.autoQuote.select('year', '${y}')">
          ${y}
        </button>
      `).join('')}
    </div>
  `;
}

// 3. Make
function StepMake() {
  const showInput = state.showOtherMake;
  return `
    <h2 class="funnel-question">What is your vehicle make?</h2>
    <div class="funnel-grid-make">
      ${POPULAR_MAKES.map(make => `
        <button class="funnel-btn-make" onclick="window.autoQuote.select('make', '${make}')">
          <img src="https://logo.clearbit.com/${make.toLowerCase().replace(/\s+/g, '')}.com" onerror="this.parentElement.classList.add('no-logo')" />
          <span>${make}</span>
        </button>
      `).join('')}
       <button class="funnel-btn-make" onclick="window.autoQuote.showOtherMakeInput()" style="${showInput ? 'display:none' : ''}">
          <span style="font-size:1.6rem;">🔍</span>
          <span>Other</span>
        </button>
    </div>
    ${showInput ? `
      <div class="funnel-form-group" style="margin-top: 1.5rem;">
        <input type="text" id="customMakeInput" class="funnel-input" placeholder="Type your car brand..." autocomplete="off" />
        <button class="funnel-btn-primary" onclick="window.autoQuote.submitCustomMake()">Continue</button>
      </div>
    ` : ''}
  `;
}

// 4. Model
function StepModel() {
  if (state.models.length === 0) {
    return `<div class="funnel-loading">Loading models for ${state.data.year} ${state.data.make}...</div>`;
  }
  const uniqueModels = [...new Set(state.models.map(m => m.Model_Name))].sort();

  return `
    <h2 class="funnel-question">What is the model of your ${state.data.year} ${state.data.make}?</h2>
    <div class="funnel-list-model">
      ${uniqueModels.map(m => `
        <button class="funnel-btn-list" onclick="window.autoQuote.select('model', '${m}')">
          ${m}
        </button>
      `).join('')}
    </div>
  `;
}

// 5. Ownership
function StepOwnership() {
  return `
    <h2 class="funnel-question">Do you own or lease your ${getVehicleName()}?</h2>
    <div class="funnel-list-options">
       <button class="funnel-btn-option" onclick="window.autoQuote.select('ownership', 'Owned')">Owned</button>
       <button class="funnel-btn-option" onclick="window.autoQuote.select('ownership', 'Financed')">Financed</button>
       <button class="funnel-btn-option" onclick="window.autoQuote.select('ownership', 'Leased')">Leased</button>
    </div>
    `;
}

// 6. Primary Use
function StepPrimaryUse() {
  return `
    <h2 class="funnel-question">What is the primary use for your ${getVehicleName()}?</h2>
    <div class="funnel-list-options">
       <button class="funnel-btn-option" onclick="window.autoQuote.select('primaryUse', 'Commute')">Commute</button>
       <button class="funnel-btn-option" onclick="window.autoQuote.select('primaryUse', 'Pleasure')">Pleasure</button>
       <button class="funnel-btn-option" onclick="window.autoQuote.select('primaryUse', 'Business')">Business</button>
       <button class="funnel-btn-option" onclick="window.autoQuote.select('primaryUse', 'Farm')">Farm</button>
    </div>
    `;
}

// 7. Mileage
function StepMileage() {
  const options = ['Less than 5,000', '5,000 - 10,000', '10,000 - 15,000', '15,000 - 20,000', 'More than 20,000'];
  return `
    <h2 class="funnel-question">Estimated annual mileage for your ${getVehicleName()}?</h2>
    <div class="funnel-list-options">
      ${options.map(opt => `
        <button class="funnel-btn-option" onclick="window.autoQuote.select('mileage', '${opt}')">
          ${opt}
        </button>
      `).join('')}
    </div>
  `;
}

// 8. Coverage Level
function StepCoverage() {
  return `
    <h2 class="funnel-question">How much coverage do you need?</h2>
    <div class="funnel-list-options">
       <button class="funnel-btn-option" onclick="window.autoQuote.select('coverageLevel', 'State Minimum')">State Minimum</button>
       <button class="funnel-btn-option" onclick="window.autoQuote.select('coverageLevel', 'Standard Protection')">Standard Protection</button>
       <button class="funnel-btn-option" onclick="window.autoQuote.select('coverageLevel', 'High Protection')">High Protection</button>
    </div>
    `;
}

// 9. Insurance History
function StepInsuranceHistory() {
  return `
    <h2 class="funnel-question">Have you had insurance in the last 30 days?</h2>
    <div class="funnel-grid-2">
       <button class="funnel-btn-option" onclick="window.autoQuote.select('insuranceHistory', 'Yes')">Yes</button>
       <button class="funnel-btn-option" onclick="window.autoQuote.select('insuranceHistory', 'No')">No</button>
    </div>
  `;
}

// 9b. Previous Carrier (New Step)
function StepPreviousCarrier() {
  return `
    <h2 class="funnel-question">What is the name of your previous insurance carrier?</h2>
    <div class="funnel-form-group">
        <input type="text" placeholder="Carrier Name (e.g. Geico, State Farm)" class="funnel-input" id="carrierInput" />
        <button class="funnel-btn-primary" onclick="window.autoQuote.submitCarrier()">Continue →</button>
    </div>
  `;
}

// 10. Drivers Count
function StepDriversCount() {
  return `
    <h2 class="funnel-question">How many drivers will be on your policy?</h2>
    <div class="funnel-grid-2">
       <button class="funnel-btn-option" onclick="window.autoQuote.select('driversCount', '1')">1</button>
       <button class="funnel-btn-option" onclick="window.autoQuote.select('driversCount', '2')">2</button>
       <button class="funnel-btn-option" onclick="window.autoQuote.select('driversCount', '3')">3</button>
       <button class="funnel-btn-option" onclick="window.autoQuote.select('driversCount', '4+')">4+</button>
    </div>
    `;
}

// 11. Gender
function StepGender() {
  return `
    <h2 class="funnel-question">What is your gender?</h2>
    <div class="funnel-list-options">
       <button class="funnel-btn-option" onclick="window.autoQuote.select('gender', 'Male')">Male</button>
       <button class="funnel-btn-option" onclick="window.autoQuote.select('gender', 'Female')">Female</button>
       <button class="funnel-btn-option" onclick="window.autoQuote.select('gender', 'Non-Binary')">Non-Binary</button>
    </div>
  `;
}

// 12. Marital Status
function StepMaritalStatus() {
  return `
    <h2 class="funnel-question">What is your marital status?</h2>
    <div class="funnel-list-options">
       <button class="funnel-btn-option" onclick="window.autoQuote.select('maritalStatus', 'Married')">Married</button>
       <button class="funnel-btn-option" onclick="window.autoQuote.select('maritalStatus', 'Single')">Single</button>
       <button class="funnel-btn-option" onclick="window.autoQuote.select('maritalStatus', 'Divorced')">Divorced</button>
       <button class="funnel-btn-option" onclick="window.autoQuote.select('maritalStatus', 'Widowed')">Widowed</button>
    </div>
    `;
}

// 13. Education
function StepEducation() {
  const opts = ['High School Diploma', 'Some College', 'Associate Degree', 'Bachelors Degree', 'Masters Degree', 'PhD/Doctorate'];
  return `
    <h2 class="funnel-question">What is your education level?</h2>
    <div class="funnel-list-options">
      ${opts.map(o => `<button class="funnel-btn-option" onclick="window.autoQuote.select('education', '${o}')">${o}</button>`).join('')}
    </div>
    `;
}

// 14. Occupation
function StepOccupation() {
  const opts = ['Employed', 'Self Employed', 'Business Owner', 'Retired', 'Student', 'Unemployed'];
  return `
    <h2 class="funnel-question">What is your occupation?</h2>
    <div class="funnel-list-options">
      ${opts.map(o => `<button class="funnel-btn-option" onclick="window.autoQuote.select('occupation', '${o}')">${o}</button>`).join('')}
    </div>
    `;
}

// 15. Credit
function StepCredit() {
  const opts = ['Excellent (720+)', 'Good (680 - 719)', 'Average (580 - 679)', 'Poor (Below 580)'];
  return `
    <h2 class="funnel-question">What is your credit score?</h2>
    <div class="funnel-list-options">
      ${opts.map(o => `<button class="funnel-btn-option" onclick="window.autoQuote.select('credit', '${o}')">${o}</button>`).join('')}
    </div>
  `;
}

// 16. Homeowner
function StepHomeowner() {
  return `
    <h2 class="funnel-question">Are you a homeowner?</h2>
    <div class="funnel-list-options">
       <button class="funnel-btn-option" onclick="window.autoQuote.select('homeowner', 'Yes')">Yes, I own my home</button>
       <button class="funnel-btn-option" onclick="window.autoQuote.select('homeowner', 'No')">No, I do not own my home</button>
    </div>
  `;
}

// 17. Accidents
function StepAccidents() {
  return `
    <h2 class="funnel-question">At-fault accidents in past 3 years?</h2>
    <div class="funnel-grid-4">
       <button class="funnel-btn-option" onclick="window.autoQuote.select('accidents', '0')">0</button>
       <button class="funnel-btn-option" onclick="window.autoQuote.select('accidents', '1')">1</button>
       <button class="funnel-btn-option" onclick="window.autoQuote.select('accidents', '2')">2</button>
       <button class="funnel-btn-option" onclick="window.autoQuote.select('accidents', '3+')">3+</button>
    </div>
    `;
}

// 18. Tickets
function StepTickets() {
  return `
    <h2 class="funnel-question">Tickets/Violations in past 3 years?</h2>
    <div class="funnel-grid-4">
       <button class="funnel-btn-option" onclick="window.autoQuote.select('tickets', '0')">0</button>
       <button class="funnel-btn-option" onclick="window.autoQuote.select('tickets', '1')">1</button>
       <button class="funnel-btn-option" onclick="window.autoQuote.select('tickets', '2')">2</button>
       <button class="funnel-btn-option" onclick="window.autoQuote.select('tickets', '3+')">3+</button>
    </div>
    `;
}

// 19. DUI
function StepDUI() {
  return `
    <h2 class="funnel-question">DUI conviction in past 3 years?</h2>
    <div class="funnel-grid-2">
       <button class="funnel-btn-option" onclick="window.autoQuote.select('dui', 'Yes')">Yes</button>
       <button class="funnel-btn-option" onclick="window.autoQuote.select('dui', 'No')">No</button>
    </div>
    `;
}

// 20. Suspended
function StepSuspended() {
  return `
    <h2 class="funnel-question">License suspended/revoked in past 3 years?</h2>
    <div class="funnel-grid-2">
       <button class="funnel-btn-option" onclick="window.autoQuote.select('suspended', 'Yes')">Yes</button>
       <button class="funnel-btn-option" onclick="window.autoQuote.select('suspended', 'No')">No</button>
    </div>
    `;
}

// 21. Military
function StepMilitary() {
  return `
    <h2 class="funnel-question">Have you served in the U.S. Military?</h2>
    <div class="funnel-grid-2">
       <button class="funnel-btn-option" onclick="window.autoQuote.select('military', 'Yes')">Yes</button>
       <button class="funnel-btn-option" onclick="window.autoQuote.select('military', 'No')">No</button>
    </div>
    `;
}

// 22. Renters -> REMOVED

// 23. Name 
function StepName() {
  return `
    <h2 class="funnel-question">What is your name?</h2>
    <div class="funnel-form-group">
        <input type="text" placeholder="First Name" class="funnel-input" id="firstName" style="margin-bottom: 10px;" />
        <input type="text" placeholder="Last Name" class="funnel-input" id="lastName" />
        <button class="funnel-btn-primary" onclick="window.autoQuote.submitName()">Continue →</button>
    </div>
    `;
}

// 24. Address (CONSOLIDATED)
function StepAddress() {
  return `
    <h2 class="funnel-question">Where should we send your quotes?</h2>
    <div class="funnel-form-group">
        <input type="text" placeholder="Street Address" class="funnel-input" id="addressInput" style="margin-bottom: 10px;" />
        <div style="display: flex; gap: 10px; margin-bottom: 10px;">
           <input type="text" placeholder="City" class="funnel-input" id="cityInput" style="flex: 2;" />
           <select class="funnel-input" id="stateInput" style="flex: 1;">
              <option value="" disabled selected>State</option>
              <option value="AL">AL</option><option value="AK">AK</option><option value="AZ">AZ</option><option value="AR">AR</option>
              <option value="CA">CA</option><option value="CO">CO</option><option value="CT">CT</option><option value="DE">DE</option>
              <option value="FL">FL</option><option value="GA">GA</option><option value="HI">HI</option><option value="ID">ID</option>
              <option value="IL">IL</option><option value="IN">IN</option><option value="IA">IA</option><option value="KS">KS</option>
              <option value="KY">KY</option><option value="LA">LA</option><option value="ME">ME</option><option value="MD">MD</option>
              <option value="MA">MA</option><option value="MI">MI</option><option value="MN">MN</option><option value="MS">MS</option>
              <option value="MO">MO</option><option value="MT">MT</option><option value="NE">NE</option><option value="NV">NV</option>
              <option value="NH">NH</option><option value="NJ">NJ</option><option value="NM">NM</option><option value="NY">NY</option>
              <option value="NC">NC</option><option value="ND">ND</option><option value="OH">OH</option><option value="OK">OK</option>
              <option value="OR">OR</option><option value="PA">PA</option><option value="RI">RI</option><option value="SC">SC</option>
              <option value="SD">SD</option><option value="TN">TN</option><option value="TX">TX</option><option value="UT">UT</option>
              <option value="VT">VT</option><option value="VA">VA</option><option value="WA">WA</option><option value="WV">WV</option>
              <option value="WI">WI</option><option value="WY">WY</option>
           </select>
        </div>
        <input type="text" placeholder="Zip Code" class="funnel-input" id="zipInput2" value="${state.data.zipCode}" readonly style="background: rgba(255,255,255,0.1); cursor: not-allowed;" />
        <button class="funnel-btn-primary" onclick="window.autoQuote.submitAddress()">Continue →</button>
    </div>
    `;
}

// 25. Birthdate
function StepBirthdate() {
  // Robust attachment for DOB mask
  setTimeout(() => {
    const input = document.getElementById('dobInput');
    if (input) {
      // Remove old listeners to avoid duplicates if re-rendering
      const newClone = input.cloneNode(true);
      if (input.parentNode) {
        input.parentNode.replaceChild(newClone, input);
        newClone.addEventListener('input', (e) => {
          let v = e.target.value.replace(/\D/g, '');
          if (v.length > 8) v = v.substring(0, 8);
          if (v.length > 4) v = v.slice(0, 2) + '/' + v.slice(2, 4) + '/' + v.slice(4);
          else if (v.length > 2) v = v.slice(0, 2) + '/' + v.slice(2);
          e.target.value = v;
        });
        // Focus back on input if lost
        newClone.focus();
      }
    }
  }, 100);

  return `
    <h2 class="funnel-question">What is your birth date?</h2>
    <div class="funnel-form-group">
        <input type="tel" placeholder="MM / DD / YYYY" class="funnel-input" id="dobInput" maxlength="10" value="${state.data.birthdate || ''}" />
        <button class="funnel-btn-primary" onclick="window.autoQuote.submitDOB()">Continue →</button>
    </div>
    `;
}

// 26. Contact (CONSOLIDATED EMAIL + PHONE)
function StepContact() {
  return `
    <h2 class="funnel-question">Where can agents reach you?</h2>
    <div class="funnel-form-group">
        <input type="email" placeholder="Email Address" class="funnel-input" id="emailInput" style="margin-bottom: 10px;" />
        <input type="tel" placeholder="Phone Number" class="funnel-input" id="phoneInput" />
        <button class="funnel-btn-primary" onclick="window.autoQuote.submitContact()">Continue →</button>
    </div>
    <p class="funnel-legal">By clicking continue you agree to our <a href="/terms.html" target="_blank" style="color: #718096;">Terms & Conditions</a> and <a href="/privacy-policy.html" target="_blank" style="color: #718096;">Privacy Policy</a>.</p>
    `;
}

// 27. Current Premium (UPDATED options)
function StepCurrentPremium() {
  // New Options: <$39, $39-$60
  const opts = ['Less than $39/mo', '$39 - $60/mo', '$61 - $100/mo', '$101 - $150/mo', 'More than $150/mo', 'Currently Uninsured'];
  return `
    <h2 class="funnel-question">How much do you currently pay for insurance?</h2>
    <div class="funnel-list-options">
      ${opts.map(o => `<button class="funnel-btn-option" onclick="window.autoQuote.select('currentPremium', '${o}')">${o}</button>`).join('')}
    </div>
    `;
}

// 28. Submit / Result
function StepResult() {
  // Generate Code
  const randCode = Math.floor(Math.random() * (20 - 10 + 1)) + 10;
  const code = `ABX${randCode}`;

  // Send data in background
  submitToSheet();

  return `
    <div class="funnel-result-container">
        <div class="funnel-rate-lock">
            <h2 class="funnel-result-header">🔒 Rates have been locked!</h2>
            <p class="funnel-result-sub" style="font-size: 1.4rem; color: var(--clr-accent);">
                Reference Code: <strong>${code}</strong>
            </p>
        </div>
        
        <p class="funnel-result-sub">Click below to get directly in contact with the best licensed agent and use this code to get a special 15 percent discount!</p>
        
        <a href="tel:2395421117" class="funnel-btn-primary funnel-btn-shaky" style="text-decoration: none; display: inline-block;">
           📞 Call Now: (239) 542-1117
        </a>

        <p class="funnel-result-sub" style="margin-top: 20px; font-weight: 600;">
            Remember your Reference Code: <span style="color: var(--clr-accent);">${code}</span>
        </p>

        <div class="funnel-disclaimer">
            <p>By submitting this form, I am providing express written consent to being contacted by <a href="https://anchorlineinsurance.com/" target="_blank" rel="noopener noreferrer">Anchor Line Insurance</a>, its agents, representatives, or affiliated insurance partners, which I agree may contact me to discuss my interest in insurance products, including offers of insurance, at the phone number and/or email address I have provided in submitting this form.</p>
            <p>I consent by electronic signature to being contacted by telephone (via call and/or text messages) for marketing purposes at the phone number I provided in this form, even if my phone number is listed on a Do Not Call Registry, and I agree that such contact may be made using an automatic telephone dialing system and/or an artificial or prerecorded voice. Standard call, text message, and data rates may apply. I may revoke my consent at any time.</p>
            <p>I also understand that my agreement to be contacted is not a condition of purchasing any property, goods, or services, and that I may call <a href="tel:2395421117">(239) 542-1117</a> to speak with someone about obtaining an insurance quote.</p>
            <p>By submitting this form, I affirm that I have read and agree to the <a href="https://anchorlineinsurance.com/" target="_blank" rel="noopener noreferrer">Anchor Line Insurance</a> <a href="/terms.html" target="_blank" rel="noopener noreferrer">Terms & Conditions</a> and <a href="/privacy-policy.html" target="_blank" rel="noopener noreferrer">Privacy Policy</a>.</p>
        </div>
    </div>
    `;
}

// ─── MAIN RENDER ───

function renderStep() {
  switch (state.step) {
    case 0: return StepZipCode();
    case 1: return StepYear();
    case 2: return StepMake();
    case 3: return StepModel();
    case 4: return StepOwnership();
    case 5: return StepPrimaryUse();
    case 6: return StepMileage();
    case 7: return StepCoverage();
    case 8: return StepInsuranceHistory();
    case 9: return StepPreviousCarrier(); // New Step
    case 10: return StepDriversCount();
    case 11: return StepGender();
    case 12: return StepMaritalStatus();
    case 13: return StepEducation();
    case 14: return StepOccupation();
    case 15: return StepCredit();
    case 16: return StepHomeowner();
    case 17: return StepAccidents();
    case 18: return StepTickets();
    case 19: return StepDUI();
    case 20: return StepSuspended();
    case 21: return StepMilitary();
    // Case 22 Renters REMOVED
    case 22: return StepName();
    case 23: return StepAddress();
    case 24: return StepBirthdate();
    case 25: return StepContact();
    case 26: return StepCurrentPremium();
    case 27: return StepResult();
    default: return StepResult();
  }
}

function render() {
  const app = document.getElementById('autoQuoteContainer');
  if (!app) return;

  const showBack = state.step > 0 && state.step <= 26; // Not on first step or result

  app.innerHTML = `
    <div class="auto-funnel">
      ${state.step < 26 ? ProgressBar() : ''}
      ${showBack ? `<button class="funnel-btn-back" onclick="window.autoQuote.goBack()">← Back</button>` : ''}
      <div class="funnel-content anim is-visible">
        ${renderStep()}
      </div>
    </div>
  `;
}

// ─── EXPORT ───

window.autoQuote = {
  select: updateData,
  goBack: () => {
    if (state.step > 0) {
      // If we're on the step AFTER carrier and user said no insurance, skip carrier going back too
      if (state.step === 10 && state.data.insuranceHistory !== 'Yes - had insurance recently') {
        state.step = 8; // Skip carrier, go back to insurance history
      } else {
        state.step--;
      }
      state.showOtherMake = false;
      render();
    }
  },
  showOtherMakeInput: () => {
    state.showOtherMake = true;
    render();
    setTimeout(() => {
      const input = document.getElementById('customMakeInput');
      if (input) input.focus();
    }, 100);
  },
  submitCustomMake: () => {
    const val = document.getElementById('customMakeInput').value.trim();
    if (val && val.length >= 2) {
      updateData('make', val);
      state.showOtherMake = false;
    } else showError('Please enter a valid car brand name');
  },
  submitZip: () => {
    const val = document.getElementById('zipInput').value;
    if (val && val.length >= 5) updateData('zipCode', val);
    else showError('Please enter a valid Zip Code');
  },
  submitCarrier: () => {
    const val = document.getElementById('carrierInput').value;
    if (val) {
      state.data.previousCarrier = val;
      state.step++;
      render();
    } else showError('Please enter your previous carrier name');
  },
  submitName: () => {
    const first = document.getElementById('firstName').value;
    const last = document.getElementById('lastName').value;
    if (first && last) {
      state.data.firstName = first;
      state.data.lastName = last;
      state.step++;
      render();
    } else showError('Please enter your full name');
  },
  submitAddress: () => {
    const address = document.getElementById('addressInput').value;
    const city = document.getElementById('cityInput').value;
    const st = document.getElementById('stateInput').value;

    if (address && city && st) {
      state.data.address = address;
      state.data.city = city;
      state.data.state = st;
      state.step++;
      render();
    } else showError('Please complete your address info');
  },
  submitContact: () => {
    const email = document.getElementById('emailInput').value;
    const phone = document.getElementById('phoneInput').value;
    if (email && email.includes('@') && phone) {
      state.data.email = email;
      state.data.phone = phone;
      state.step++;
      render();
    } else showError('Please provide valid contact information');
  },
  submitDOB: () => {
    const val = document.getElementById('dobInput').value;
    const isValidDate = /^(0[1-9]|1[0-2])\/(0[1-9]|[12]\d|3[01])\/(19|20)\d{2}$/.test(val);

    if (isValidDate) {
      const year = parseInt(val.split('/')[2]);
      const currentYear = new Date().getFullYear();
      if (year > currentYear || year < 1900) {
        showError('Please enter a valid birth year');
        return;
      }

      state.data.birthdate = val;
      state.step++;
      render();
    }
    else showError('Please enter a valid date of birth (MM/DD/YYYY)');
  }
};

export function initQuoter() {
  // Read zip from URL if coming from landing page
  const params = new URLSearchParams(window.location.search);
  const zipFromUrl = params.get('zip');
  if (zipFromUrl && /^\d{5}$/.test(zipFromUrl)) {
    state.data.zipCode = zipFromUrl;
    state.step = 1; // Skip zip step, go straight to vehicle year
  }
  render();
}
