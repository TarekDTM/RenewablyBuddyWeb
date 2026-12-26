import type { Formatters } from '../format'

/** Figures the API sends with a panel-health finding (see HealthFinding.params). */
export type FindingParams = Record<string, unknown> & {
  ratio?: number
  [key: string]: unknown
}
type FindingText = (p: FindingParams, f: Formatters) => { title: string; detail: string }

const num = (v: unknown) => (typeof v === 'number' ? v : NaN)
const hourRange = (hours: unknown) => {
  if (!Array.isArray(hours) || hours.length === 0) return ''
  const hs = hours.filter((h): h is number => typeof h === 'number').sort((a, b) => a - b)
  const parts: string[] = []
  let start = hs[0]
  let prev = hs[0]
  const flush = (end: number) =>
    parts.push(`${String(start).padStart(2, '0')}:00–${String(end + 1).padStart(2, '0')}:00`)
  for (const h of hs.slice(1)) {
    if (h !== prev + 1) {
      flush(prev)
      start = h
    }
    prev = h
  }
  flush(prev)
  return parts.join(', ')
}
export const helpers = { num, hourRange }

const stringName = (p: FindingParams) =>
  p.device ? `String ${String(p.string)} on ${String(p.device)}` : `String ${String(p.string)}`

const findings: Record<string, FindingText> = {
  needs_system_size: () => ({
    title: 'Enter the installed system size',
    detail:
      "The performance check compares output with the panels' rating, so it needs the installed size (kWp) in the " +
      'project settings. The string comparison below works without it.',
  }),
  no_irradiance_sensor: () => ({
    title: 'No irradiance sensor readings',
    detail:
      'Without a sunlight sensor the check compares output with a typical day for the month, so a cloudy spell can ' +
      "look like a fault. Readings from the board's irradiance sensor make the check exact.",
  }),
  panels_hot: (p, f) => ({
    title: `Panels reached ${f.number(num(p.max_c), 0)} °C`,
    detail:
      `Hot panels produce less (about ${f.number(num(p.heat_loss_pct), 1)}% of the rated output was lost to heat in ` +
      'this period). This is normal on hot days; make sure air can flow behind the panels.',
  }),
  irradiance_sensor_blocked: (p, f) => ({
    title: 'The sunlight sensor reads dark while the panels produce',
    detail:
      `For about ${f.number(num(p.hours), 1)} hours the panels produced well while the sensor read almost no ` +
      "sunlight. Check that the sensor isn't covered, shaded or disconnected.",
  }),
  not_enough_sunlight: (p, f) => ({
    title: 'Not enough sunlit readings yet',
    detail:
      `The performance check needs at least ${f.number(num(p.min_hours), 0)} hours of readings in good sunlight ` +
      `(${f.number(num(p.bright_wm2), 0)} W/m² or more); there are ${f.number(num(p.hours), 1)}.`,
  }),
  irradiance_sensor_low: (p, f) => ({
    title: 'The sunlight sensor reads lower than the panels receive',
    detail:
      `The panels delivered ${f.pct(num(p.ratio))} of what the measured sunlight allows, which isn't possible. ` +
      'The sensor is probably dirty, shaded or tilted differently from the panels. Clean it and check it faces the ' +
      "same way as the panels; until then the performance figure can't be trusted.",
  }),
  low_performance: (p, f) => ({
    title: `Panels are delivering ${f.pct(num(p.ratio))} of what they should`,
    detail:
      `In the sunlight measured, the panels should have delivered ${f.number(num(p.expected_kwh), 1)} kWh in the ` +
      `bright hours, but delivered ${f.number(num(p.actual_kwh), 1)}. Heavy dirt, shading or a fault is likely; see ` +
      "the string results below, and have an installer check the system if cleaning doesn't help.",
  }),
  slightly_low_performance: (p, f) => ({
    title: `Panels are delivering ${f.pct(num(p.ratio))} of what they should`,
    detail:
      `A healthy system delivers ${f.pct(num(p.good_from))} or more. Dust is the most common cause: cleaning the ` +
      'panels usually brings it back.',
  }),
  sudden_drop: (p, f) => ({
    title: `Output dropped suddenly on ${typeof p.date === 'string' ? f.dayMonth(p.date) : ''}`,
    detail:
      `Performance fell from about ${f.pct(num(p.before))} to ${f.pct(num(p.after))} and has stayed down. A sudden ` +
      'drop usually means a fault (a string or panel stopped working, a tripped breaker) or something new casting shade.',
  }),
  declining_performance: (p, f) => ({
    title: 'Output is slowly declining',
    detail:
      `Performance went from about ${f.pct(num(p.first))} to ${f.pct(num(p.second))} over the period, in the same ` +
      'sunlight. Dust building up on the panels is the usual cause; cleaning them should bring it back.',
  }),
  not_enough_days: (p, f) => ({
    title: 'Not enough full days of readings yet',
    detail:
      `Without a sunlight sensor the check needs at least ${f.number(num(p.min_days), 0)} full days of readings; ` +
      `there are ${f.number(num(p.days), 0)}.`,
  }),
  below_typical: (p, f) => ({
    title: `Output is ${f.pct(num(p.ratio))} of a typical day here`,
    detail:
      'This can be cloudy or dusty weather as well as dirty or faulty panels; without a sunlight sensor the check ' +
      "can't tell which. If it continues on clear days, clean the panels and have them checked.",
  }),
  single_string: () => ({
    title: 'Only one string is measured',
    detail: 'Strings are checked by comparing them with each other, so this needs two or more.',
  }),
  string_dead: (p, f) => ({
    title: `${stringName(p)} is producing nothing`,
    detail:
      `It carries ${f.number(num(p.current_a), 1)} A while the others carry about ${f.number(num(p.others_a), 1)} A. ` +
      'Typical causes: a blown string fuse, a loose or burnt connector, or an isolator switched off. Have an ' +
      "installer check it; don't unplug DC connectors under load.",
  }),
  string_weak: (p, f) => ({
    title: `${stringName(p)} produces ${f.pct(num(p.relative_current))} of the others' current all day`,
    detail:
      'Weak all day, not just at certain hours, points to dirt on these panels (bird droppings, dust) or a damaged ' +
      'or degraded panel. Clean them first; if it stays weak, have the panels tested.',
  }),
  string_shaded: (p, f) => ({
    title: `${stringName(p)} is weak around ${hourRange(p.hours)}`,
    detail:
      `It drops to about ${f.pct(num(p.dip))} of the others' current only at those times of day, which is what ` +
      'shade looks like: a tree, wall, water tank or dish between the sun and part of the panels at that hour. ' +
      'Removing it, or moving the panels, recovers the output.',
  }),
  string_low_voltage: (p, f) => ({
    title: `${stringName(p)} is missing ${f.pct(num(p.missing))} of its voltage`,
    detail:
      'Part of the string is being bypassed: failed bypass diodes or a damaged panel (cracked cells, burnt ' +
      'junction box). In a string of 10 panels each panel is about 10% of the voltage. Have the panels in this ' +
      'string tested.',
  }),
  strings_need_light: () => ({
    title: 'Strings not compared yet',
    detail: "Strings are compared in good sunlight; there aren't enough such readings yet.",
  }),
  readings_inconsistent: (p, f) => ({
    title: "AC output is higher than the panels' DC input",
    detail:
      `The inverter reports ${f.pct(num(p.efficiency))} of the DC power measured on the strings, which isn't ` +
      "possible. The board's current or voltage sensors probably need calibrating, or a string isn't wired to the board.",
  }),
  inverter_low_efficiency: (p, f) => ({
    title: `The inverter converts only ${f.pct(num(p.efficiency))} of the panels' power`,
    detail:
      'Normal is 94–98%. An inverter that runs hot (blocked vents, direct sun), or one that is failing, converts ' +
      'less. Check its ventilation and ask the installer to look at it.',
  }),
}

export const en = {
  meta: {
    title: 'Renewable Buddy',
    description: 'Plan your solar system and see what it saves you',
  },
  common: {
    appName: 'Renewable Buddy',
    homeLink: 'Renewable Buddy home',
    signOut: 'Sign out',
    signIn: 'Sign in',
    back: 'Back',
    next: 'Next',
    skip: 'Skip',
    cancel: 'Cancel',
    home: 'Home',
    farm: 'Farm',
    notGiven: 'Not given',
    perKWh: 'per kWh',
    goToSignIn: 'Go to sign in',
    backToSignIn: 'Back to sign in',
    requestNewLink: 'Request a new link',
    emailAddress: 'Email address',
    emailPlaceholder: 'you@example.com',
    password: 'Password',
    name: 'Name',
    continue: 'Continue',
    showChart: 'Show chart',
    showTable: 'Show table',
    noData: 'No data',
    chartLabel: (title: string) => `${title} chart. Use "Show table" for the values.`,
    togglePassword: 'Toggle password visibility',
  },
  language: {
    label: 'Language',
    en: 'English',
    ar: 'العربية',
  },
  nav: {
    projects: 'Projects',
    loadCalculator: 'Load calculator',
    account: 'Account',
    guide: 'Device guide',
  },
  errors: {
    unreachable: 'Could not reach the server. Check your connection and try again.',
    generic: 'Something went wrong.',
    status: (status: number) => `Request failed with status ${status}`,
    /**
     * The page-language text for an API error code and its figures, or
     * undefined to show the API's own (English) message, as English does.
     */
    api: (_code: string, _params: Record<string, unknown> = {}): string | undefined => undefined,
    /** The page-language name of a field the API reports a problem with. */
    field: (field: string): string => field.replaceAll('_', ' '),
  },
  validation: {
    passwordRequired: 'Password is required',
    passwordMin: 'Be at least 8 characters long',
    passwordMax: 'Be at most 72 characters long',
    passwordLetter: 'Contain at least one letter',
    passwordNumber: 'Contain at least one number',
    passwordSpecial: 'Contain at least one special character',
    emailRequired: 'Email is required',
    emailInvalid: 'Please enter a valid email',
    nameRequired: 'Name is required',
    nameMin: 'Name must be at least 2 characters long',
    confirmRequired: 'Please confirm your password',
    passwordsDiffer: 'Passwords do not match',
  },
  passwordStrength: { low: 'Low', medium: 'Medium', high: 'High' },
  landing: {
    getStarted: 'Get started',
    hero: 'Save money. Save the planet.',
    intro: 'Renewable Buddy helps you plan a solar system and then shows, month by month, how much it saves you.',
    cta: 'Get your free solar plan',
    haveAccount: 'I have an account',
    features: [
      {
        title: 'Size your system',
        body: 'Tell us your bill and appliances and get a suggested solar system size for your home or farm.',
      },
      {
        title: 'Watch it live',
        body: 'Connect your inverter or meter and see solar, load, grid and battery power as it happens.',
      },
      {
        title: 'Count the savings',
        body: 'Each month we price your energy with your own tariff and show what solar saved you.',
      },
    ],
  },
  authLayout: {
    heroLine1: 'Save money.',
    heroLine2: 'Save the planet.',
    heroBody: 'Size a solar system for your home or farm, then watch what it produces and saves, month by month.',
  },
  login: {
    title: 'Welcome back',
    subtitle: 'Sign in to see your projects and savings.',
    wrongCredentials: "That email and password don't match an account.",
    forgot: 'Forgot your password?',
    noAccount: "Don't have an account? ",
    createOne: 'Create one free',
  },
  demo: {
    title: 'Try the live demo',
    body: 'Explore example homes and farms with devices sending readings right now. No sign-up needed.',
    button: 'Open the demo',
    account: 'Demo account',
    banner: "You're in the read-only demo: look around freely. Changes are turned off.",
  },
  signup: {
    title: 'Create your account',
    subtitle: 'Get your free personalised solar plan in under 5 minutes.',
    namePlaceholder: 'Your name',
    passwordPlaceholder: 'At least 8 characters',
    confirm: 'Confirm password',
    confirmPlaceholder: 'Repeat your password',
    create: 'Create account',
    haveAccount: 'Already have an account? ',
    checkEmail: 'Check your email',
    sentTo: (email: string) => `We sent an activation link to ${email}. Open it to activate your account, then sign in.`,
    noEmail: 'No email after a few minutes? Check your spam folder, or ',
    requestNew: 'request a new link',
  },
  forgot: {
    title: 'Reset your password',
    subtitle: "We'll email you a link to choose a new password.",
    send: 'Send reset link',
    sent: "If that address has an account, we've emailed it a link to reset the password.",
  },
  reset: {
    incompleteTitle: 'Link incomplete',
    incompleteSubtitle: 'This page needs the link from your password reset email.',
    doneTitle: 'Password changed',
    doneSubtitle: 'Sign in with your new password.',
    invalidLink: 'This reset link is invalid or has expired.',
    title: 'Choose a new password',
    newPassword: 'New password',
    confirmNew: 'Confirm new password',
    save: 'Save new password',
  },
  activate: {
    doneTitle: 'Your account is active',
    doneSubtitle: 'Thanks for confirming your email. You can now sign in.',
    invalidLink: 'This activation link is invalid or has expired. Request a new one below.',
    title: 'Activate your account',
    subtitle: 'Enter the code from your welcome email, or ask for a new one.',
    code: 'Activation code',
    codePlaceholder: '26-character code',
    activate: 'Activate',
    resendLabel: 'Send me a new activation email',
    resend: 'Resend email',
    noticeBody: (email: string) =>
      `We sent an activation link to ${email}. Open it to finish setting up your account, then come back here.`,
    newOnItsWay: 'A new activation email is on its way.',
    haveCode: 'I have a code',
  },
  dashboard: {
    hi: (name: string) => `Hi ${name}`,
    subtitle: 'Your solar projects',
    newProject: 'New project',
    emptyTitle: 'No projects yet',
    emptyBody: 'Tell us about your home or farm and get a solar plan in a few minutes.',
    createFirst: 'Create your first project',
    monthlyBill: (amount: string) => `Monthly bill: ${amount}`,
    tieredTariff: 'Official tariff',
    flatRate: (rate: string) => `Flat rate: ${rate} per kWh`,
  },
  profile: {
    title: 'Account',
    email: 'Email',
    status: 'Status',
    active: 'Active',
    notActivated: 'Not activated',
    memberSince: 'Member since',
    passwordHelp: "We'll email you a link to choose a new one. Changing it signs you out on every device.",
    changePassword: 'Change password',
  },
  onboarding: {
    steps: { Site: 'Site', Bill: 'Bill', Location: 'Location', Appliances: 'Appliances', Review: 'Review' },
    stepOf: (n: number, total: number, name: string) => `Step ${n} of ${total} · ${name}`,
    homeDescription: 'Villas, apartments and family homes',
    farmDescription: 'Agriculture, livestock and desert farms',
    chooseSite: 'Choose the kind of site.',
    enterBill: 'Enter your average monthly bill.',
    enterRate: 'Enter the price you pay per kWh.',
    bothCoords: 'Enter both latitude and longitude, or leave both empty.',
    latRange: 'Latitude must be between -90 and 90.',
    lngRange: 'Longitude must be between -180 and 180.',
    nameProject: 'Give the project a name.',
    noGeolocation: "Your browser can't share its location. Enter the coordinates instead.",
    locationDenied: 'Location permission was denied. Enter the coordinates instead, or skip this step.',
    locationFailed: "Couldn't get your location. Enter the coordinates instead, or skip this step.",
    defaultFarmName: 'My farm',
    defaultHomeName: 'My home',
    siteQuestion: 'What kind of site is this?',
    siteType: 'Site type',
    billQuestion: "What's your average monthly electricity bill?",
    billHelp: 'This helps size the right solar system for you.',
    perMonth: (currency: string) => `${currency} / month`,
    monthlyBill: 'Monthly bill',
    exactAmount: (currency: string) => `Or type the exact amount (${currency})`,
    howCharged: 'How are you charged?',
    onePrice: 'One price per kWh',
    schemeOption: (title: string, from: string) => `${title} (official tariff, from ${from})`,
    tariffsFailed: "Couldn't load the tariff list; you can still enter a price per kWh.",
    tariffsHelp: 'Official tariffs charge more per kWh as you use more each month.',
    pricePerKWh: (currency: string) => `Price per kWh (${currency})`,
    pricePlaceholder: "It's printed on your bill",
    locationQuestion: 'Where is the site?',
    locationHelp: 'Sunlight depends on where you are. This step is optional.',
    useLocation: 'Use my current location',
    latitude: 'Latitude',
    longitude: 'Longitude',
    appliancesQuestion: 'What do you run on electricity?',
    appliancesHelp: 'Add your appliances to estimate your daily use. You can skip this and add it later.',
    nameQuestion: 'Name your project',
    projectName: 'Project name',
    summarySite: 'Site',
    summaryBill: 'Monthly bill',
    summaryTariff: 'Tariff',
    summaryLocation: 'Location',
    summaryDaily: 'Daily use from appliances',
    flatSummary: (rate: string, currency: string) => `${rate} ${currency} per kWh`,
    create: 'Create project',
  },
  loadCalculator: {
    title: 'Load calculator',
    intro: 'Add the appliances you use to see your daily electricity use and a suggested solar system size.',
    categories: 'Appliance categories',
    add: (name: string) => `Add ${name}`,
    typical: (watts: string, hours: string) => `about ${watts} W · ${hours} h/day`,
    appliance: 'Appliance',
    howMany: 'How many',
    watts: 'Watts',
    hoursPerDay: 'Hours / day',
    kwhPerDay: 'kWh / day',
    fewer: (name: string) => `One fewer ${name}`,
    more: (name: string) => `One more ${name}`,
    wattsOf: (name: string) => `${name} watts`,
    hoursOf: (name: string) => `${name} hours per day`,
    remove: (name: string) => `Remove ${name}`,
    dailyUse: 'Daily use',
    monthlyUse: 'Monthly use',
    peak: 'Everything on at once',
    suggested: 'Suggested panels',
    basisLocal: (source: string, yieldKWh: string) =>
      `Estimates from typical appliance figures and ${source} for your location: 1 kWp makes ${yieldKWh} kWh a day on average there. `,
    basisFallback: (sunHours: number, efficiency: number) =>
      `Estimates from typical appliance figures, ${sunHours} peak sun hours a day and ${efficiency}% system efficiency. `,
    confirm: 'A solar installer should confirm the final size.',
  },
  appliances: {
    categories: {
      kitchen: 'Kitchen',
      climate: 'Cooling & heating',
      laundry: 'Laundry',
      lighting: 'Lighting',
      office: 'Home & office',
      farm: 'Farm & water',
    },
    names: {
      fridge: 'Refrigerator',
      freezer: 'Chest freezer',
      microwave: 'Microwave',
      kettle: 'Electric kettle',
      oven: 'Electric oven',
      dishwasher: 'Dishwasher',
      'ac-15': 'Air conditioner 1.5 HP',
      'ac-225': 'Air conditioner 2.25 HP',
      fan: 'Ceiling fan',
      'water-heater': 'Electric water heater',
      heater: 'Space heater',
      washer: 'Washing machine',
      dryer: 'Clothes dryer',
      iron: 'Clothes iron',
      led: 'LED bulb',
      tube: 'Fluorescent tube',
      flood: 'Outdoor flood light',
      tv: 'Television',
      laptop: 'Laptop',
      desktop: 'Desktop computer',
      router: 'Wi-Fi router',
      charger: 'Phone charger',
      'pump-1hp': 'Water pump 1 HP',
      'pump-3hp': 'Irrigation pump 3 HP',
      milking: 'Milking machine',
      'heat-lamp': 'Poultry heat lamp',
      'cold-room': 'Cold room',
    } as Record<string, string>,
  },
  project: {
    notFound: "This project doesn't exist.",
    backToProjects: 'Back to projects',
    projects: 'Projects',
    tariff: (title: string) => `Tariff: ${title}`,
    flatRate: (rate: string, currency: string) => `Flat rate: ${rate} ${currency} per kWh`,
    closeEditor: 'Close editor',
    edit: 'Edit project',
  },
  plan: {
    title: 'Your solar plan',
    monthlyBill: 'Monthly bill',
    monthlyFromBill: 'Monthly use (from bill)',
    dailyUse: 'Daily use',
    fromAppliances: 'from your appliance list',
    fromBill: 'from your monthly bill',
    suggested: 'Suggested panels',
    installed: (kwp: string) => `installed: ${kwp} kWp`,
    chartTitle: (kwp: string) => `Expected output of ${kwp} kWp per month (kWh)`,
    yourUse: (kwh: string) => `Your use: about ${kwh} kWh/month`,
    basis: (p: {
      source: string
      slope: number
      facing: string
      daily: string
      low: string
      high: string
      losses: number
    }) =>
      `Based on ${p.source} for this location: 1 kWp of panels, tilted ${p.slope}° and facing ${p.facing}, makes ` +
      `${p.daily} kWh a day on average, from ${p.low} to ${p.high}, after ${p.losses}% system losses. ` +
      'The suggestion covers your use on an average day; winter months produce less.',
    yieldIn: (kwh: string, month: string) => `${kwh} in ${month}`,
    directions: ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'],
    addLocation: "Add the site's location (Edit project) for an estimate based on local sunshine. Until then: ",
    noSunData: 'Local sunshine data is unavailable right now, so this uses a typical figure: ',
    loadingSun: 'Loading local sunshine data… Meanwhile: ',
    rough: (sunHours: number, efficiency: number) =>
      `rough estimate assuming ${sunHours} peak sun hours a day and ${efficiency}% system efficiency.`,
    confirm: 'A solar installer should confirm the final size.',
    tiersLoading: " The tariff's rates are still loading or unavailable.",
  },
  live: {
    title: 'Right now',
    device: (id: number) => `Device ${id}`,
    reported: (ago: string) => `Reported ${ago}`,
    justNow: 'just now',
    minAgo: (n: number) => `${n} min ago`,
    hoursAgo: (n: number) => `${n} h ago`,
    daysAgo: (n: number) => `${n} days ago`,
    solar: 'Solar',
    load: 'Load',
    grid: 'Grid',
    battery: 'Battery',
    stored: (kwh: string, capacity: string) => `${kwh} of ${capacity} kWh stored`,
    noSensor: 'no sensor',
    importing: 'importing',
    exporting: 'exporting',
    idle: 'idle',
    sunlight: 'Sunlight on panels',
    panelTemp: 'Panel temperature',
    string: (n: number) => `String ${n}`,
  },
  power: {
    title: 'Power',
    range: 'Time range',
    day: 'Last 24 hours',
    week: 'Last 7 days',
    noReadings:
      'No readings in this period. Once a device on this site starts sending data, its power flows appear here.',
    average: 'Average power (kW)',
    gridNote: 'Grid is positive while importing and negative while exporting.',
    battery: 'Battery charge (%)',
    time: 'Time',
  },
  charts: { month: 'Month' },
  savings: {
    title: 'Savings',
    enterSize:
      "Enter your installed system size (Edit project) to compare your panels' output with what they should produce here.",
    afterThreeDays: (hours: number) =>
      `The comparison with expected output appears after 3 days of readings this month (${hours} hours so far).`,
    vsExpected: 'Solar output vs expected this month',
    vsExpectedHelp: (actual: string, expected: string, kwp: string, days: string) =>
      `${actual} of ${expected} kWh expected from ${kwp} kWp over ${days} days of readings`,
    lowWarning:
      "Your panels are producing well below what's typical here for this time of year. A cloudy spell can explain it; " +
      'if it lasts, check for dust, shading or a fault.',
    savedSince: (month: string) => `Saved since ${month}`,
    thisMonth: (saved: string, solar: string, days: string) =>
      `This month so far (${days} days of readings): saved ${saved}, ${solar} kWh from solar.`,
    wouldHavePaid: 'Would have paid',
    paidForGrid: 'Paid for grid power',
    solarProduced: 'Solar produced',
    chartTitle: (currency: string) => `Savings per month (${currency})`,
    noReadings: 'No readings yet, so there are no savings to show.',
    explanation:
      'Savings = what your whole load would have cost from the grid, minus what you paid for the energy you actually ' +
      'imported, priced with your tariff per calendar month (official tariffs include the monthly service fee, the consumption stamp where it applies, and the fee for a month with zero use). ' +
      "Exported energy isn't credited. The totals cover the last 12 months; the current month counts only the days so far.",
    noRatesWarning: "The project's tariff has no rates yet, so costs can't be calculated.",
  },
  health: {
    title: 'Panel health',
    period: 'Period',
    yesterdayToday: 'Yesterday & today',
    lastDays: (n: number) => `Last ${n} days`,
    status: {
      good: 'Healthy',
      watch: 'Worth a look',
      problem: 'Problem found',
      not_enough_data: 'Not enough data yet',
    },
    stringStatus: {
      ok: 'OK',
      shaded: 'Shaded at times',
      weak: 'Weak',
      low_voltage: 'Low voltage',
      dead: 'Not producing',
    },
    noReadings:
      'No readings in this period. With the monitoring board on the inverter, this checks every day that the panels ' +
      'deliver what the measured sunlight allows, compares the panel strings with each other, and tells you what to ' +
      'do about dust, shade or faults.',
    performance: 'Performance',
    notRated: 'not rated yet',
    ofRated: (good: string) => `of rated output in the measured sunlight; healthy from ${good}`,
    ofTypical: 'of a typical day here (no sunlight sensor)',
    strings: 'Strings',
    okOf: (ok: number, total: number) => `${ok} of ${total} OK`,
    compared: 'compared with each other',
    notMeasured: 'not measured',
    inverter: 'Inverter efficiency',
    inverterNormal: 'normal is 94–98%',
    needsStrings: 'needs string readings',
    hottest: 'Hottest panel',
    heatLoss: (pct: string) => `${pct}% lost to heat`,
    noSensor: 'no sensor',
    allGood: 'Everything looks right: the panels deliver what the sunlight allows and the strings match.',
    stringsTitle: 'Strings in good sunlight',
    colString: 'String',
    colVoltage: 'Voltage',
    colCurrent: 'Current',
    colCurrentVs: 'Current vs others',
    colVoltageVs: 'Voltage vs others',
    colStatus: 'Status',
    colWeakAt: 'Weak at',
    dailySensor: 'Daily performance (% of rated output in the measured sunlight)',
    dailyTypical: 'Daily output (% of a typical day here)',
    noFullDay: 'no full day of readings',
    healthyFrom: (pct: string) => `Healthy from ${pct}`,
    explainSensor:
      'Performance compares the energy the panels delivered with what their rating gives in the sunlight the ' +
      "board's sensor measured, corrected for panel temperature, so cloudy days don't count against them. ",
    explainTypical:
      'Without a sunlight sensor, output is compared with the PVGIS typical day for the month, so weather can look ' +
      'like a fault. ',
    explainStrings: 'Strings are compared at the same moments, which assumes they have the same panels and face the same way.',
    findings,
  },
  devices: {
    title: 'Devices',
    subtitle: 'Inverters or meters on site that send readings to Renewable Buddy.',
    keyFor: (name: string) => `Key for ${name}`,
    keyOnce: "Copy it into the device now. For security it is not stored and won't be shown again.",
    copyKey: 'Copy key',
    example: 'The device sends readings like this (up to 500 at a time):',
    saved: "I've saved the key",
    colName: 'Name',
    colId: 'Device ID',
    colStatus: 'Status',
    colLast: 'Last reading',
    colBattery: 'Battery',
    batteryCapacity: (kwh: string) => `${kwh} kWh`,
    batteryHelp: 'Usable capacity, as the inverter reports it',
    colActions: 'Actions',
    active: 'Active',
    disabled: 'Disabled',
    never: 'Never',
    disable: 'Disable',
    enable: 'Enable',
    newKey: 'New key',
    deleteWithData: 'Delete with its data',
    remove: 'Remove',
    add: 'Add a device',
    idPlaceholder: 'MAC address or serial number',
    nameOptional: 'Name (optional)',
    namePlaceholder: 'Roof inverter',
    addButton: 'Add device',
    guideLink: 'How to connect a device',
  },
  guide: {
    title: 'Connect a device',
    intro:
      'Inverters, meters and monitoring boards send their readings to Renewable Buddy over the internet. Set one up in four steps.',
    copy: 'Copy code',
    add: {
      title: 'Add the device to a project',
      body: 'Open the project the device belongs to and, under Devices, enter its ID (its MAC address or serial number) and an optional name. Then choose Add device.',
      link: 'Go to your projects',
    },
    key: {
      title: 'Save the device key',
      body: "Renewable Buddy then shows the device's key, which starts with rbd_. It is shown only once: store it on the device now, for example in its flash memory. If it's lost, choose New key next to the device; the old key stops working at once.",
      tip: 'Disable stops a device from sending readings without deleting the ones it has sent.',
    },
    send: {
      title: 'Send readings',
      body: 'The device sends its readings to this address, with its key in a header:',
      address: 'Address',
      headers: 'Headers',
      examples: "Start from one of these examples and replace the sample numbers with your inverter's values:",
    },
    check: {
      title: 'Check that it works',
      body: "After the first upload, the device's Last reading column shows the time, and the project page shows live power within a minute or two.",
      none: 'Still nothing? Check that the key is right and the device is Active, and look at the answer the server sent (below).',
    },
    fields: {
      title: 'What a reading contains',
      intro:
        'Each reading needs recorded_at and at least one measurement. Send only what your device measures and leave the rest out; unknown fields are refused.',
      colField: 'Field',
      colUnit: 'Unit',
      colMeaning: 'Meaning',
      required: 'Required',
      utcTime: 'UTC time',
      meaning: {
        recorded_at: "When the reading was taken, e.g. 2026-12-05T10:41:00Z. For a minute's average, use the minute's start.",
        pv_power_watts: 'Solar power the inverter is producing.',
        load_power_watts: 'Power the home or farm is using.',
        grid_power_watts: 'Power from the grid: positive when buying, negative when exporting.',
        battery_soc_pct: 'Battery charge, 0 to 100.',
        battery_voltage_v: 'Battery voltage.',
        battery_capacity_kwh: "The battery's usable capacity, as the inverter or battery system reports it.",
        irradiance_wm2: "Sunlight on the panels, from a sensor at the panels' tilt (0 to 1800).",
        panel_temp_c: 'Temperature on the back of a panel (−40 to 120).',
        strings: "Each panel string's index (from 1, up to 24), voltage_v and current_a.",
      },
      health:
        'For the panel health check, also send irradiance_wm2, panel_temp_c and strings from a monitoring board, and set the installed size (kWp) on the project.',
    },
    rules: {
      title: 'Timing and reliability',
      items: [
        "Send a reading every minute: the minute's average, stamped with the minute's start. Or collect them and send up to 500 at a time; every 5 minutes is fine.",
        "Keep the device's clock right with NTP. Readings more than 5 minutes in the future are refused.",
        'If the connection drops, keep the readings and send them in order when it is back. Readings more than 7 days old are refused.',
        'Sending a reading again is safe: one whose time was already received is skipped.',
        'Keep sending at night. Zero solar power is data too.',
      ],
    },
    answers: {
      title: 'What the server answers',
      ok: 'Stored. The answer says how many readings were stored and how many were skipped because they had already arrived.',
      unauthorized: 'The key is wrong or the device is disabled. Check the key, or make a new one.',
      invalid:
        "A reading is invalid; the answer names the field. Nothing from that upload is stored, so fix it rather than sending it again as it is.",
      retry: 'The server is busy or has a temporary problem. Wait (see the Retry-After header) and send the readings again.',
    },
  },
  edit: {
    bothCoords: 'Enter both latitude and longitude, or leave both empty.',
    conflict: 'This project was changed somewhere else. Reload the page and try again.',
    site: 'Site',
    monthlyBill: 'Monthly bill',
    dailyUse: 'Daily use (kWh, optional)',
    tariff: 'Tariff',
    official: (title: string) => `${title} (official)`,
    installed: 'Installed solar (kWp)',
    installedPlaceholder: 'Leave empty if not installed yet',
    installedHelp: "Used to compare your panels' output with what they should produce.",
    location: 'Location (latitude, longitude)',
    locationHelp: 'Gives a sizing estimate based on local sunshine.',
    pricePerKWh: 'Price per kWh',
    save: 'Save changes',
    confirmDelete: 'Delete the project, its devices and all readings?',
    delete: 'Delete',
    keep: 'Keep',
    deleteProject: 'Delete project',
  },
}

export type Dictionary = typeof en
