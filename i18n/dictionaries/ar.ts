import type { Formatters } from '../format'
import { helpers, type Dictionary, type FindingParams } from './en'

const { num, hourRange } = helpers
type FindingText = (p: FindingParams, f: Formatters) => { title: string; detail: string }

const stringName = (p: FindingParams) =>
  p.device ? `السلسلة ${String(p.string)} على ${String(p.device)}` : `السلسلة ${String(p.string)}`

const findings: Record<string, FindingText> = {
  needs_system_size: () => ({
    title: 'أدخل قدرة النظام المركّب',
    detail:
      'يقارن فحص الأداء الإنتاج بالقدرة الاسمية للألواح، لذا يحتاج إلى القدرة المركّبة (kWp) في إعدادات المشروع. ' +
      'مقارنة السلاسل أدناه تعمل بدونها.',
  }),
  no_irradiance_sensor: () => ({
    title: 'لا توجد قراءات من حساس الإشعاع الشمسي',
    detail:
      'بدون حساس لأشعة الشمس يقارن الفحص الإنتاج بيوم نموذجي في الشهر، لذلك قد تبدو فترة غائمة وكأنها عطل. ' +
      'قراءات حساس الإشعاع في لوحة المراقبة تجعل الفحص دقيقًا.',
  }),
  panels_hot: (p, f) => ({
    title: `وصلت حرارة الألواح إلى ${f.number(num(p.max_c), 0)} °C`,
    detail:
      `الألواح الساخنة تنتج أقل (فُقد نحو ${f.number(num(p.heat_loss_pct), 1)}% من الإنتاج الاسمي بسبب الحرارة ` +
      'في هذه الفترة). هذا طبيعي في الأيام الحارة؛ تأكد من أن الهواء يمر خلف الألواح.',
  }),
  irradiance_sensor_blocked: (p, f) => ({
    title: 'حساس الشمس يقرأ ظلامًا بينما الألواح تنتج',
    detail:
      `لمدة ${f.number(num(p.hours), 1)} ساعة تقريبًا أنتجت الألواح جيدًا بينما قرأ الحساس شمسًا شبه معدومة. ` +
      'تأكد من أن الحساس غير مغطى أو مظلل أو مفصول.',
  }),
  not_enough_sunlight: (p, f) => ({
    title: 'لا توجد قراءات كافية في ضوء الشمس بعد',
    detail:
      `يحتاج فحص الأداء إلى ${f.number(num(p.min_hours), 0)} ساعة على الأقل من القراءات في شمس جيدة ` +
      `(${f.number(num(p.bright_wm2), 0)} W/m² أو أكثر)؛ المتوفر ${f.number(num(p.hours), 1)}.`,
  }),
  irradiance_sensor_low: (p, f) => ({
    title: 'حساس الشمس يقرأ أقل مما تستقبله الألواح',
    detail:
      `أنتجت الألواح ${f.pct(num(p.ratio))} مما تسمح به الشمس المقاسة، وهذا غير ممكن. ` +
      'على الأرجح الحساس متسخ أو مظلل أو مائل بزاوية مختلفة عن الألواح. نظّفه وتأكد أنه في نفس اتجاه الألواح؛ ' +
      'وحتى ذلك الحين لا يمكن الاعتماد على رقم الأداء.',
  }),
  low_performance: (p, f) => ({
    title: `الألواح تنتج ${f.pct(num(p.ratio))} مما يجب`,
    detail:
      `في الشمس المقاسة كان يجب أن تنتج الألواح ${f.number(num(p.expected_kwh), 1)} kWh في ساعات السطوع، ` +
      `لكنها أنتجت ${f.number(num(p.actual_kwh), 1)}. الأرجح وجود اتساخ شديد أو ظل أو عطل؛ راجع نتائج السلاسل أدناه، ` +
      'واطلب من فني التركيب فحص النظام إذا لم يُفِد التنظيف.',
  }),
  slightly_low_performance: (p, f) => ({
    title: `الألواح تنتج ${f.pct(num(p.ratio))} مما يجب`,
    detail:
      `النظام السليم ينتج ${f.pct(num(p.good_from))} أو أكثر. الغبار هو السبب الأكثر شيوعًا، وتنظيف الألواح ` +
      'يعيد الإنتاج عادةً.',
  }),
  sudden_drop: (p, f) => ({
    title: `انخفض الإنتاج فجأة يوم ${typeof p.date === 'string' ? f.dayMonth(p.date) : ''}`,
    detail:
      `انخفض الأداء من نحو ${f.pct(num(p.before))} إلى ${f.pct(num(p.after))} وبقي منخفضًا. الانخفاض المفاجئ يعني ` +
      'عادةً عطلًا (سلسلة أو لوح توقف عن العمل، أو قاطع فصل) أو شيئًا جديدًا يُلقي ظلًا.',
  }),
  declining_performance: (p, f) => ({
    title: 'الإنتاج يتراجع ببطء',
    detail:
      `انتقل الأداء من نحو ${f.pct(num(p.first))} إلى ${f.pct(num(p.second))} خلال الفترة في نفس ضوء الشمس. ` +
      'تراكم الغبار على الألواح هو السبب المعتاد، وتنظيفها يعيد الإنتاج.',
  }),
  not_enough_days: (p, f) => ({
    title: 'لا توجد أيام كاملة كافية من القراءات بعد',
    detail:
      `بدون حساس للشمس يحتاج الفحص إلى ${f.number(num(p.min_days), 0)} أيام كاملة على الأقل من القراءات؛ ` +
      `المتوفر ${f.number(num(p.days), 0)}.`,
  }),
  below_typical: (p, f) => ({
    title: `الإنتاج ${f.pct(num(p.ratio))} من يوم نموذجي هنا`,
    detail:
      'قد يكون السبب طقسًا غائمًا أو مغبرًا، أو ألواحًا متسخة أو معطلة؛ وبدون حساس للشمس لا يستطيع الفحص التمييز. ' +
      'إذا استمر ذلك في الأيام الصافية فنظّف الألواح واطلب فحصها.',
  }),
  single_string: () => ({
    title: 'تُقاس سلسلة واحدة فقط',
    detail: 'تُفحص السلاسل بمقارنتها ببعضها، لذا يلزم وجود سلسلتين أو أكثر.',
  }),
  string_dead: (p, f) => ({
    title: `${stringName(p)} لا تنتج شيئًا`,
    detail:
      `تحمل ${f.number(num(p.current_a), 1)} A بينما تحمل السلاسل الأخرى نحو ${f.number(num(p.others_a), 1)} A. ` +
      'الأسباب المعتادة: فيوز سلسلة محترق، أو موصل مرتخٍ أو محترق، أو مفتاح عزل مفصول. اطلب من فني التركيب ' +
      'فحصها؛ ولا تفصل موصلات التيار المستمر أثناء التحميل.',
  }),
  string_weak: (p, f) => ({
    title: `${stringName(p)} تنتج ${f.pct(num(p.relative_current))} من تيار السلاسل الأخرى طوال اليوم`,
    detail:
      'الضعف طوال اليوم، وليس في ساعات معينة فقط، يشير إلى اتساخ هذه الألواح (فضلات طيور، غبار) أو لوح تالف أو ' +
      'متدهور. نظّفها أولًا؛ وإذا بقيت ضعيفة فاطلب اختبار الألواح.',
  }),
  string_shaded: (p, f) => ({
    title: `${stringName(p)} ضعيفة حوالي ${hourRange(p.hours)}`,
    detail:
      `ينخفض تيارها إلى نحو ${f.pct(num(p.dip))} من تيار السلاسل الأخرى في هذه الأوقات فقط، وهذا شكل الظل: ` +
      'شجرة أو جدار أو خزان مياه أو طبق استقبال بين الشمس وجزء من الألواح في تلك الساعة. إزالته، أو نقل الألواح، ' +
      'يعيد الإنتاج.',
  }),
  string_low_voltage: (p, f) => ({
    title: `${stringName(p)} ينقصها ${f.pct(num(p.missing))} من جهدها`,
    detail:
      'جزء من السلسلة يتم تجاوزه: دايودات تجاوز معطلة أو لوح تالف (خلايا متشققة، صندوق توصيل محترق). في سلسلة ' +
      'من 10 ألواح يمثل كل لوح نحو 10% من الجهد. اطلب اختبار ألواح هذه السلسلة.',
  }),
  strings_need_light: () => ({
    title: 'لم تُقارن السلاسل بعد',
    detail: 'تُقارن السلاسل في ضوء شمس جيد، ولا توجد قراءات كافية من هذا النوع بعد.',
  }),
  readings_inconsistent: (p, f) => ({
    title: 'خرج التيار المتردد أعلى من دخل التيار المستمر من الألواح',
    detail:
      `يُبلغ الإنفرتر عن ${f.pct(num(p.efficiency))} من قدرة التيار المستمر المقاسة على السلاسل، وهذا غير ممكن. ` +
      'على الأرجح تحتاج حساسات التيار أو الجهد في لوحة المراقبة إلى معايرة، أو هناك سلسلة غير موصلة باللوحة.',
  }),
  inverter_low_efficiency: (p, f) => ({
    title: `الإنفرتر يحوّل ${f.pct(num(p.efficiency))} فقط من قدرة الألواح`,
    detail:
      'الطبيعي 94–98%. الإنفرتر الذي يسخن (فتحات تهوية مسدودة، شمس مباشرة) أو الذي بدأ يتعطل يحوّل أقل. ' +
      'افحص تهويته واطلب من فني التركيب معاينته.',
  }),
}

// The API sends each error with a stable code (and, for a field, the
// figures in its message); these word them in Arabic. A code not listed
// here shows the API's English message.
type Params = Record<string, unknown>
const n = (v: unknown) => (typeof v === 'number' ? v : Number(v))
const unitAr = (p: Params, count: number) =>
  p.unit === 'bytes' ? 'بايت' : count <= 10 ? 'أحرف' : 'حرفًا'
const VALUES: Record<string, string> = { residential: 'سكني', farm: 'زراعي', '5min': '5 دقائق', hour: 'ساعة' }

const API_CODES: Record<string, (p: Params) => string> = {
  // Whole-request errors.
  invalid_credentials: () => 'البريد الإلكتروني أو كلمة المرور غير صحيحة.',
  invalid_token: () => 'انتهت جلستك. سجّل الدخول مرة أخرى.',
  authentication_required: () => 'يجب تسجيل الدخول للوصول إلى هذه الصفحة.',
  inactive_account: () => 'يجب تفعيل حسابك أولًا.',
  not_permitted: () => 'ليست لدى حسابك صلاحية الوصول إلى هذا.',
  read_only_account: () => 'هذا حساب تجريبي للقراءة فقط: يمكنك التصفح، لكن التعديلات متوقفة.',
  not_found: () => 'لم يُعثر على ما طلبته.',
  server_error: () => 'واجه الخادم مشكلة ولم يتمكن من إتمام طلبك.',
  edit_conflict: () => 'غيّر أحدٌ هذا السجل في الوقت نفسه. أعد التحميل وحاول مرة أخرى.',
  rate_limited: () => 'طلبات كثيرة جدًا. انتظر قليلًا ثم حاول مرة أخرى.',
  invalid_device_key: () => 'مفتاح الجهاز غير صالح أو غير مفعّل.',
  tariff_in_use: () => 'هذه التعريفة مستخدمة في مشروع أو أكثر.',
  solar_unavailable: () => 'خدمة بيانات الطاقة الشمسية (PVGIS) غير متاحة الآن. حاول لاحقًا.',
  self_delete: () => 'لا يمكنك حذف حسابك من هنا.',
  bad_request: () => 'الطلب غير صالح.',
  // Field errors.
  required: () => 'مطلوب.',
  invalid_email: () => 'أدخل بريدًا إلكترونيًا صالحًا.',
  too_long: (p) => `يجب ألا يزيد عن ${n(p.max)} ${unitAr(p, n(p.max))}.`,
  too_short: (p) => `يجب ألا يقل عن ${n(p.min)} ${unitAr(p, n(p.min))}.`,
  token_format: () => 'الرمز غير صالح.',
  must_be_positive: () => 'يجب أن يكون أكبر من صفر.',
  not_negative: () => 'يجب ألا يكون سالبًا.',
  positive_integer: () => 'يجب أن يكون عددًا صحيحًا موجبًا.',
  integer: () => 'يجب أن يكون عددًا صحيحًا.',
  between: (p) => `يجب أن يكون بين ${n(p.min)} و${n(p.max)}.`,
  below: (p) => `يجب أن يكون أقل من ${n(p.max)}.`,
  at_most: (p) => `الحد الأقصى ${n(p.max)}${p.million ? ' مليون' : ''}.`,
  invalid_timezone: () => 'يجب أن تكون منطقة زمنية صحيحة مثل Africa/Cairo.',
  invalid_url: () => 'يجب أن يكون رابط http أو https.',
  coordinates_together: () => 'أدخل خط العرض وخط الطول معًا.',
  one_of: (p) =>
    `يجب أن يكون واحدًا من: ${(Array.isArray(p.values) ? p.values : []).map((v) => VALUES[String(v)] ?? String(v)).join('، ')}.`,
  invalid_date: () => 'يجب أن يكون تاريخًا بالصيغة YYYY-MM-DD.',
  invalid_month: () => 'يجب أن يكون شهرًا بالصيغة YYYY-MM.',
  invalid_time: (p) => `يجب أن يكون وقتًا بصيغة RFC 3339، مثل ${String(p.example ?? '')}.`,
  before_end: () => 'يجب أن يكون قبل تاريخ النهاية.',
  not_after_end: () => 'يجب ألا يكون بعد تاريخ النهاية.',
  range_too_long: (p) => `يجب ألا تتجاوز المدة ${n(p.max)} شهرًا.`,
  range_too_long_for_resolution: () => 'المدة طويلة جدًا لهذه الدقة.',
  min_items: () => 'يجب أن يحتوي على عنصر واحد على الأقل.',
  max_items: (p) => `يجب ألا يزيد عن ${n(p.max)} عنصرًا.`,
  too_old: (p) => `يجب ألا يكون أقدم من ${n(p.max)} أيام.`,
  in_future: () => 'يجب ألا يكون في المستقبل.',
  expired_activation_token: () => 'رابط التفعيل غير صالح أو منتهي الصلاحية.',
  expired_reset_token: () => 'رابط إعادة تعيين كلمة المرور غير صالح أو منتهي الصلاحية.',
  email_taken: () => 'يوجد حساب بهذا البريد الإلكتروني بالفعل.',
  device_uid_taken: () => 'هناك جهاز مسجَّل بهذا المعرّف بالفعل.',
  tariff_required: () => 'اختر تعريفة أو أدخل سعرًا ثابتًا للكيلوواط ساعة.',
  scheme_without_rates: () => 'هذه التعريفة ليست لها أسعار بعد.',
}

const API_FIELDS: Record<string, string> = {
  name: 'الاسم',
  email: 'البريد الإلكتروني',
  password: 'كلمة المرور',
  token: 'الرمز',
  title: 'الاسم',
  description: 'الوصف',
  latitude: 'خط العرض',
  longitude: 'خط الطول',
  timezone: 'المنطقة الزمنية',
  site_type: 'نوع الموقع',
  system_kwp: 'قدرة النظام',
  tariff_scheme_id: 'التعريفة',
  flat_electricity_rate: 'سعر الكهرباء',
  monthly_bill: 'الفاتورة الشهرية',
  uid: 'معرّف الجهاز',
  from: 'من',
  to: 'إلى',
}

export const ar: Dictionary = {
  meta: {
    title: 'Renewable Buddy',
    description: 'خطط لنظامك الشمسي وشاهد كم يوفر لك',
  },
  common: {
    appName: 'Renewable Buddy',
    homeLink: 'الصفحة الرئيسية لـ Renewable Buddy',
    signOut: 'تسجيل الخروج',
    signIn: 'تسجيل الدخول',
    back: 'السابق',
    next: 'التالي',
    skip: 'تخطٍّ',
    cancel: 'إلغاء',
    home: 'منزل',
    farm: 'مزرعة',
    notGiven: 'غير محدد',
    perKWh: 'لكل kWh',
    goToSignIn: 'الذهاب لتسجيل الدخول',
    backToSignIn: 'العودة لتسجيل الدخول',
    requestNewLink: 'طلب رابط جديد',
    emailAddress: 'البريد الإلكتروني',
    emailPlaceholder: 'you@example.com',
    password: 'كلمة المرور',
    name: 'الاسم',
    continue: 'متابعة',
    showChart: 'عرض الرسم البياني',
    showTable: 'عرض الجدول',
    noData: 'لا توجد بيانات',
    chartLabel: (title: string) => `رسم بياني: ${title}. استخدم "عرض الجدول" لرؤية القيم.`,
    togglePassword: 'إظهار أو إخفاء كلمة المرور',
  },
  language: {
    label: 'اللغة',
    en: 'English',
    ar: 'العربية',
  },
  nav: {
    projects: 'المشروعات',
    loadCalculator: 'حاسبة الأحمال',
    account: 'الحساب',
    guide: 'دليل الأجهزة',
  },
  errors: {
    unreachable: 'تعذر الوصول إلى الخادم. تحقق من اتصالك وحاول مرة أخرى.',
    generic: 'حدث خطأ ما.',
    status: (status: number) => `فشل الطلب (الحالة ${status})`,
    api: (code: string, params: Record<string, unknown> = {}): string | undefined => API_CODES[code]?.(params),
    field: (field: string): string => API_FIELDS[field] ?? field.replaceAll('_', ' '),
  },
  validation: {
    passwordRequired: 'كلمة المرور مطلوبة',
    passwordMin: 'يجب ألا تقل عن 8 أحرف',
    passwordMax: 'يجب ألا تزيد على 72 حرفًا',
    passwordLetter: 'يجب أن تحتوي على حرف واحد على الأقل',
    passwordNumber: 'يجب أن تحتوي على رقم واحد على الأقل',
    passwordSpecial: 'يجب أن تحتوي على رمز خاص واحد على الأقل',
    emailRequired: 'البريد الإلكتروني مطلوب',
    emailInvalid: 'أدخل بريدًا إلكترونيًا صحيحًا',
    nameRequired: 'الاسم مطلوب',
    nameMin: 'يجب ألا يقل الاسم عن حرفين',
    confirmRequired: 'أكّد كلمة المرور',
    passwordsDiffer: 'كلمتا المرور غير متطابقتين',
  },
  passwordStrength: { low: 'ضعيفة', medium: 'متوسطة', high: 'قوية' },
  landing: {
    getStarted: 'ابدأ الآن',
    hero: 'وفّر فلوسك. احمِ كوكبك.',
    intro: 'يساعدك Renewable Buddy على تخطيط نظام طاقة شمسية، ثم يوضح لك شهرًا بعد شهر كم يوفر لك.',
    cta: 'احصل على خطتك الشمسية مجانًا',
    haveAccount: 'لدي حساب',
    features: [
      {
        title: 'حدد حجم نظامك',
        body: 'أخبرنا بفاتورتك وأجهزتك واحصل على حجم مقترح لنظام الطاقة الشمسية لمنزلك أو مزرعتك.',
      },
      {
        title: 'تابعه مباشرة',
        body: 'اربط الإنفرتر أو العداد وشاهد قدرة الشمس والأحمال والشبكة والبطارية لحظة بلحظة.',
      },
      {
        title: 'احسب التوفير',
        body: 'كل شهر نسعّر استهلاكك بتعريفتك ونوضح كم وفرت لك الطاقة الشمسية.',
      },
    ],
  },
  authLayout: {
    heroLine1: 'وفّر فلوسك.',
    heroLine2: 'احمِ كوكبك.',
    heroBody: 'حدد حجم نظام شمسي لمنزلك أو مزرعتك، ثم تابع ما ينتجه وما يوفره شهرًا بعد شهر.',
  },
  login: {
    title: 'أهلًا بعودتك',
    subtitle: 'سجّل الدخول لرؤية مشروعاتك وتوفيرك.',
    wrongCredentials: 'البريد الإلكتروني وكلمة المرور لا يطابقان أي حساب.',
    forgot: 'نسيت كلمة المرور؟',
    noAccount: 'ليس لديك حساب؟ ',
    createOne: 'أنشئ حسابًا مجانًا',
  },
  demo: {
    title: 'جرّب العرض التجريبي المباشر',
    body: 'تصفّح منازل ومزارع تجريبية بأجهزة ترسل قراءاتها الآن. بدون تسجيل.',
    button: 'افتح العرض التجريبي',
    account: 'الحساب التجريبي',
    banner: 'أنت في العرض التجريبي للقراءة فقط: تصفّح بحرية. التعديلات متوقفة.',
  },
  signup: {
    title: 'أنشئ حسابك',
    subtitle: 'احصل على خطتك الشمسية المخصصة مجانًا في أقل من 5 دقائق.',
    namePlaceholder: 'اسمك',
    passwordPlaceholder: '8 أحرف على الأقل',
    confirm: 'تأكيد كلمة المرور',
    confirmPlaceholder: 'أعد كتابة كلمة المرور',
    create: 'إنشاء الحساب',
    haveAccount: 'لديك حساب بالفعل؟ ',
    checkEmail: 'تحقق من بريدك الإلكتروني',
    sentTo: (email: string) => `أرسلنا رابط التفعيل إلى ${email}. افتحه لتفعيل حسابك، ثم سجّل الدخول.`,
    noEmail: 'لم يصلك البريد بعد بضع دقائق؟ راجع مجلد الرسائل غير المرغوب فيها، أو ',
    requestNew: 'اطلب رابطًا جديدًا',
  },
  forgot: {
    title: 'إعادة تعيين كلمة المرور',
    subtitle: 'سنرسل إليك رابطًا لاختيار كلمة مرور جديدة.',
    send: 'إرسال رابط إعادة التعيين',
    sent: 'إذا كان لهذا العنوان حساب، فقد أرسلنا إليه رابطًا لإعادة تعيين كلمة المرور.',
  },
  reset: {
    incompleteTitle: 'الرابط غير مكتمل',
    incompleteSubtitle: 'تحتاج هذه الصفحة إلى الرابط الموجود في بريد إعادة تعيين كلمة المرور.',
    doneTitle: 'تم تغيير كلمة المرور',
    doneSubtitle: 'سجّل الدخول بكلمة المرور الجديدة.',
    invalidLink: 'رابط إعادة التعيين غير صالح أو انتهت صلاحيته.',
    title: 'اختر كلمة مرور جديدة',
    newPassword: 'كلمة المرور الجديدة',
    confirmNew: 'تأكيد كلمة المرور الجديدة',
    save: 'حفظ كلمة المرور الجديدة',
  },
  activate: {
    doneTitle: 'تم تفعيل حسابك',
    doneSubtitle: 'شكرًا لتأكيد بريدك الإلكتروني. يمكنك الآن تسجيل الدخول.',
    invalidLink: 'رابط التفعيل غير صالح أو انتهت صلاحيته. اطلب رابطًا جديدًا بالأسفل.',
    title: 'فعّل حسابك',
    subtitle: 'أدخل الرمز الموجود في رسالة الترحيب، أو اطلب رمزًا جديدًا.',
    code: 'رمز التفعيل',
    codePlaceholder: 'رمز من 26 حرفًا',
    activate: 'تفعيل',
    resendLabel: 'أرسل لي رسالة تفعيل جديدة',
    resend: 'إعادة الإرسال',
    noticeBody: (email: string) =>
      `أرسلنا رابط التفعيل إلى ${email}. افتحه لإكمال إعداد حسابك، ثم عُد إلى هنا.`,
    newOnItsWay: 'رسالة تفعيل جديدة في الطريق إليك.',
    haveCode: 'لدي رمز',
  },
  dashboard: {
    hi: (name: string) => `أهلًا ${name}`,
    subtitle: 'مشروعاتك الشمسية',
    newProject: 'مشروع جديد',
    emptyTitle: 'لا توجد مشروعات بعد',
    emptyBody: 'أخبرنا عن منزلك أو مزرعتك واحصل على خطة شمسية في دقائق.',
    createFirst: 'أنشئ مشروعك الأول',
    monthlyBill: (amount: string) => `الفاتورة الشهرية: ${amount}`,
    tieredTariff: 'تعريفة رسمية',
    flatRate: (rate: string) => `سعر ثابت: ${rate} لكل kWh`,
  },
  profile: {
    title: 'الحساب',
    email: 'البريد الإلكتروني',
    status: 'الحالة',
    active: 'مفعّل',
    notActivated: 'غير مفعّل',
    memberSince: 'عضو منذ',
    passwordHelp: 'سنرسل إليك رابطًا لاختيار كلمة مرور جديدة. تغييرها يسجّل خروجك من جميع الأجهزة.',
    changePassword: 'تغيير كلمة المرور',
  },
  onboarding: {
    steps: { Site: 'الموقع', Bill: 'الفاتورة', Location: 'المكان', Appliances: 'الأجهزة', Review: 'المراجعة' },
    stepOf: (n: number, total: number, name: string) => `الخطوة ${n} من ${total} · ${name}`,
    homeDescription: 'فيلات وشقق ومنازل عائلية',
    farmDescription: 'زراعة وثروة حيوانية ومزارع صحراوية',
    chooseSite: 'اختر نوع الموقع.',
    enterBill: 'أدخل متوسط فاتورتك الشهرية.',
    enterRate: 'أدخل السعر الذي تدفعه لكل kWh.',
    bothCoords: 'أدخل خط العرض وخط الطول معًا، أو اتركهما فارغين.',
    latRange: 'يجب أن يكون خط العرض بين -90 و90.',
    lngRange: 'يجب أن يكون خط الطول بين -180 و180.',
    nameProject: 'أعطِ المشروع اسمًا.',
    noGeolocation: 'متصفحك لا يستطيع مشاركة موقعك. أدخل الإحداثيات بدلًا من ذلك.',
    locationDenied: 'تم رفض إذن الموقع. أدخل الإحداثيات بدلًا من ذلك، أو تخطَّ هذه الخطوة.',
    locationFailed: 'تعذر تحديد موقعك. أدخل الإحداثيات بدلًا من ذلك، أو تخطَّ هذه الخطوة.',
    defaultFarmName: 'مزرعتي',
    defaultHomeName: 'منزلي',
    siteQuestion: 'ما نوع هذا الموقع؟',
    siteType: 'نوع الموقع',
    billQuestion: 'كم متوسط فاتورة الكهرباء الشهرية؟',
    billHelp: 'يساعدنا ذلك على تحديد الحجم المناسب لنظامك الشمسي.',
    perMonth: (currency: string) => `${currency} / شهريًا`,
    monthlyBill: 'الفاتورة الشهرية',
    exactAmount: (currency: string) => `أو اكتب المبلغ بالضبط (${currency})`,
    howCharged: 'كيف تُحاسَب؟',
    onePrice: 'سعر واحد لكل kWh',
    schemeOption: (title: string, from: string) => `${title} (تعريفة رسمية، من ${from})`,
    tariffsFailed: 'تعذر تحميل قائمة التعريفات؛ لا يزال بإمكانك إدخال سعر لكل kWh.',
    tariffsHelp: 'التعريفات الرسمية ترفع سعر الـ kWh كلما زاد استهلاكك الشهري.',
    pricePerKWh: (currency: string) => `السعر لكل kWh (${currency})`,
    pricePlaceholder: 'مطبوع على فاتورتك',
    locationQuestion: 'أين يقع الموقع؟',
    locationHelp: 'تعتمد كمية الشمس على مكانك. هذه الخطوة اختيارية.',
    useLocation: 'استخدم موقعي الحالي',
    latitude: 'خط العرض',
    longitude: 'خط الطول',
    appliancesQuestion: 'ما الأجهزة التي تعمل بالكهرباء لديك؟',
    appliancesHelp: 'أضف أجهزتك لتقدير استهلاكك اليومي. يمكنك تخطي هذه الخطوة وإضافتها لاحقًا.',
    nameQuestion: 'سمِّ مشروعك',
    projectName: 'اسم المشروع',
    summarySite: 'الموقع',
    summaryBill: 'الفاتورة الشهرية',
    summaryTariff: 'التعريفة',
    summaryLocation: 'المكان',
    summaryDaily: 'الاستهلاك اليومي من الأجهزة',
    flatSummary: (rate: string, currency: string) => `${rate} ${currency} لكل kWh`,
    create: 'إنشاء المشروع',
  },
  loadCalculator: {
    title: 'حاسبة الأحمال',
    intro: 'أضف الأجهزة التي تستخدمها لمعرفة استهلاكك اليومي من الكهرباء وحجم النظام الشمسي المقترح.',
    categories: 'فئات الأجهزة',
    add: (name: string) => `إضافة ${name}`,
    typical: (watts: string, hours: string) => `حوالي ${watts} W · ${hours} ساعة/يوم`,
    appliance: 'الجهاز',
    howMany: 'العدد',
    watts: 'الواط',
    hoursPerDay: 'ساعات / يوم',
    kwhPerDay: 'kWh / يوم',
    fewer: (name: string) => `إنقاص ${name} واحد`,
    more: (name: string) => `زيادة ${name} واحد`,
    wattsOf: (name: string) => `واط ${name}`,
    hoursOf: (name: string) => `ساعات تشغيل ${name} يوميًا`,
    remove: (name: string) => `حذف ${name}`,
    dailyUse: 'الاستهلاك اليومي',
    monthlyUse: 'الاستهلاك الشهري',
    peak: 'كل الأجهزة معًا',
    suggested: 'الألواح المقترحة',
    basisLocal: (source: string, yieldKWh: string) =>
      `تقديرات من أرقام نموذجية للأجهزة ومن ${source} لموقعك: 1 kWp ينتج هناك ${yieldKWh} kWh يوميًا في المتوسط. `,
    basisFallback: (sunHours: number, efficiency: number) =>
      `تقديرات من أرقام نموذجية للأجهزة، و${sunHours} ساعات ذروة شمسية يوميًا، وكفاءة نظام ${efficiency}%. `,
    confirm: 'يجب أن يؤكد فني تركيب الطاقة الشمسية الحجم النهائي.',
  },
  appliances: {
    categories: {
      kitchen: 'المطبخ',
      climate: 'التبريد والتدفئة',
      laundry: 'الغسيل',
      lighting: 'الإضاءة',
      office: 'المنزل والمكتب',
      farm: 'المزرعة والمياه',
    },
    names: {
      fridge: 'ثلاجة',
      freezer: 'ديب فريزر',
      microwave: 'ميكروويف',
      kettle: 'غلاية كهربائية',
      oven: 'فرن كهربائي',
      dishwasher: 'غسالة أطباق',
      'ac-15': 'تكييف 1.5 حصان',
      'ac-225': 'تكييف 2.25 حصان',
      fan: 'مروحة سقف',
      'water-heater': 'سخان مياه كهربائي',
      heater: 'دفاية',
      washer: 'غسالة ملابس',
      dryer: 'مجفف ملابس',
      iron: 'مكواة',
      led: 'لمبة LED',
      tube: 'لمبة فلورسنت',
      flood: 'كشاف خارجي',
      tv: 'تلفزيون',
      laptop: 'لابتوب',
      desktop: 'كمبيوتر مكتبي',
      router: 'راوتر Wi-Fi',
      charger: 'شاحن موبايل',
      'pump-1hp': 'موتور مياه 1 حصان',
      'pump-3hp': 'طلمبة ري 3 حصان',
      milking: 'ماكينة حلب',
      'heat-lamp': 'لمبة تدفئة دواجن',
      'cold-room': 'غرفة تبريد',
    },
  },
  project: {
    notFound: 'هذا المشروع غير موجود.',
    backToProjects: 'العودة إلى المشروعات',
    projects: 'المشروعات',
    tariff: (title: string) => `التعريفة: ${title}`,
    flatRate: (rate: string, currency: string) => `سعر ثابت: ${rate} ${currency} لكل kWh`,
    closeEditor: 'إغلاق المحرر',
    edit: 'تعديل المشروع',
  },
  plan: {
    title: 'خطتك الشمسية',
    monthlyBill: 'الفاتورة الشهرية',
    monthlyFromBill: 'الاستهلاك الشهري (من الفاتورة)',
    dailyUse: 'الاستهلاك اليومي',
    fromAppliances: 'من قائمة أجهزتك',
    fromBill: 'من فاتورتك الشهرية',
    suggested: 'الألواح المقترحة',
    installed: (kwp: string) => `المركّب: ${kwp} kWp`,
    chartTitle: (kwp: string) => `الإنتاج المتوقع لـ ${kwp} kWp شهريًا (kWh)`,
    yourUse: (kwh: string) => `استهلاكك: حوالي ${kwh} kWh/شهر`,
    basis: (p) =>
      `بناءً على ${p.source} لهذا الموقع: 1 kWp من الألواح بميل ${p.slope}° ومتجه نحو ${p.facing} ينتج ` +
      `${p.daily} kWh يوميًا في المتوسط، من ${p.low} إلى ${p.high}، بعد فواقد نظام ${p.losses}%. ` +
      'الاقتراح يغطي استهلاكك في يوم متوسط؛ أشهر الشتاء تنتج أقل.',
    yieldIn: (kwh: string, month: string) => `${kwh} في ${month}`,
    directions: ['الشمال', 'الشمال الشرقي', 'الشرق', 'الجنوب الشرقي', 'الجنوب', 'الجنوب الغربي', 'الغرب', 'الشمال الغربي'],
    addLocation: 'أضف موقع المشروع (تعديل المشروع) لتقدير مبني على شمس منطقتك. حتى ذلك الحين: ',
    noSunData: 'بيانات الشمس المحلية غير متاحة الآن، لذا نستخدم رقمًا نموذجيًا: ',
    loadingSun: 'جارٍ تحميل بيانات الشمس المحلية… وفي الأثناء: ',
    rough: (sunHours: number, efficiency: number) =>
      `تقدير تقريبي بافتراض ${sunHours} ساعات ذروة شمسية يوميًا وكفاءة نظام ${efficiency}%.`,
    confirm: 'يجب أن يؤكد فني تركيب الطاقة الشمسية الحجم النهائي.',
    tiersLoading: ' أسعار التعريفة ما زالت تُحمَّل أو غير متاحة.',
  },
  live: {
    title: 'الآن',
    device: (id: number) => `جهاز ${id}`,
    reported: (ago: string) => `آخر قراءة ${ago}`,
    justNow: 'الآن',
    minAgo: (n: number) => `منذ ${n} دقيقة`,
    hoursAgo: (n: number) => `منذ ${n} ساعة`,
    daysAgo: (n: number) => `منذ ${n} يوم`,
    solar: 'الشمس',
    load: 'الأحمال',
    grid: 'الشبكة',
    battery: 'البطارية',
    stored: (kwh: string, capacity: string) => `${kwh} من ${capacity} kWh مخزّنة`,
    noSensor: 'لا يوجد حساس',
    importing: 'سحب من الشبكة',
    exporting: 'تصدير للشبكة',
    idle: 'متوقف',
    sunlight: 'الشمس على الألواح',
    panelTemp: 'حرارة الألواح',
    string: (n: number) => `السلسلة ${n}`,
  },
  power: {
    title: 'القدرة',
    range: 'الفترة الزمنية',
    day: 'آخر 24 ساعة',
    week: 'آخر 7 أيام',
    noReadings: 'لا توجد قراءات في هذه الفترة. عندما يبدأ جهاز في هذا الموقع بإرسال البيانات، ستظهر تدفقات القدرة هنا.',
    average: 'متوسط القدرة (kW)',
    gridNote: 'قيمة الشبكة موجبة عند السحب منها وسالبة عند التصدير إليها.',
    battery: 'شحن البطارية (%)',
    time: 'الوقت',
  },
  charts: { month: 'الشهر' },
  savings: {
    title: 'التوفير',
    enterSize: 'أدخل قدرة نظامك المركّب (تعديل المشروع) لمقارنة إنتاج ألواحك بما يجب أن تنتجه هنا.',
    afterThreeDays: (hours: number) =>
      `تظهر المقارنة بالإنتاج المتوقع بعد 3 أيام من القراءات هذا الشهر (${hours} ساعة حتى الآن).`,
    vsExpected: 'الإنتاج الشمسي مقارنة بالمتوقع هذا الشهر',
    vsExpectedHelp: (actual: string, expected: string, kwp: string, days: string) =>
      `${actual} من ${expected} kWh متوقعة من ${kwp} kWp خلال ${days} أيام من القراءات`,
    lowWarning:
      'ألواحك تنتج أقل بكثير من المعتاد هنا في هذا الوقت من السنة. قد تفسر ذلك فترة غائمة؛ وإذا استمر فافحص الغبار ' +
      'أو الظل أو وجود عطل.',
    savedSince: (month: string) => `التوفير منذ ${month}`,
    thisMonth: (saved: string, solar: string, days: string) =>
      `هذا الشهر حتى الآن (${days} يوم من القراءات): وفّرت ${saved}، و${solar} kWh من الشمس.`,
    wouldHavePaid: 'كنت ستدفع',
    paidForGrid: 'دفعت للشبكة',
    solarProduced: 'إنتاج الشمس',
    chartTitle: (currency: string) => `التوفير الشهري (${currency})`,
    noReadings: 'لا توجد قراءات بعد، لذا لا يوجد توفير لعرضه.',
    explanation:
      'التوفير = تكلفة استهلاكك كله لو أخذته من الشبكة، مطروحًا منها ما دفعته فعلًا للطاقة التي سحبتها، ' +
      'مسعّرة بتعريفتك لكل شهر ميلادي (التعريفات الرسمية تشمل رسوم الخدمة الشهرية، ودمغة الاستهلاك حيث تنطبق، ورسم الشهر ذي الاستهلاك الصفري). الطاقة المصدَّرة لا تُحتسب. ' +
      'الإجماليات تغطي آخر 12 شهرًا؛ والشهر الحالي يُحسب بالأيام المنقضية منه فقط.',
    noRatesWarning: 'تعريفة المشروع ليس لها أسعار بعد، لذا لا يمكن حساب التكاليف.',
  },
  health: {
    title: 'صحة الألواح',
    period: 'الفترة',
    yesterdayToday: 'أمس واليوم',
    lastDays: (n: number) => `آخر ${n} أيام`,
    status: {
      good: 'سليمة',
      watch: 'تستحق المتابعة',
      problem: 'توجد مشكلة',
      not_enough_data: 'البيانات غير كافية بعد',
    },
    stringStatus: {
      ok: 'سليمة',
      shaded: 'مظللة أحيانًا',
      weak: 'ضعيفة',
      low_voltage: 'جهد منخفض',
      dead: 'لا تنتج',
    },
    noReadings:
      'لا توجد قراءات في هذه الفترة. مع لوحة المراقبة على الإنفرتر، يفحص هذا القسم كل يوم أن الألواح تنتج ما تسمح ' +
      'به الشمس المقاسة، ويقارن سلاسل الألواح ببعضها، ويخبرك بما يجب فعله مع الغبار أو الظل أو الأعطال.',
    performance: 'الأداء',
    notRated: 'لم يُقيَّم بعد',
    ofRated: (good: string) => `من الإنتاج الاسمي في الشمس المقاسة؛ سليم من ${good}`,
    ofTypical: 'من يوم نموذجي هنا (بدون حساس شمس)',
    strings: 'السلاسل',
    okOf: (ok: number, total: number) => `${ok} من ${total} سليمة`,
    compared: 'مقارنة ببعضها',
    notMeasured: 'غير مقاسة',
    inverter: 'كفاءة الإنفرتر',
    inverterNormal: 'الطبيعي 94–98%',
    needsStrings: 'تحتاج قراءات السلاسل',
    hottest: 'أسخن لوح',
    heatLoss: (pct: string) => `${pct}% فاقد بسبب الحرارة`,
    noSensor: 'لا يوجد حساس',
    allGood: 'كل شيء سليم: الألواح تنتج ما تسمح به الشمس والسلاسل متطابقة.',
    stringsTitle: 'السلاسل في شمس جيدة',
    colString: 'السلسلة',
    colVoltage: 'الجهد',
    colCurrent: 'التيار',
    colCurrentVs: 'التيار مقارنة بالأخرى',
    colVoltageVs: 'الجهد مقارنة بالأخرى',
    colStatus: 'الحالة',
    colWeakAt: 'ضعيفة في',
    dailySensor: 'الأداء اليومي (% من الإنتاج الاسمي في الشمس المقاسة)',
    dailyTypical: 'الإنتاج اليومي (% من يوم نموذجي هنا)',
    noFullDay: 'لا يوجد يوم كامل من القراءات',
    healthyFrom: (pct: string) => `سليم من ${pct}`,
    explainSensor:
      'يقارن الأداء الطاقة التي أنتجتها الألواح بما تعطيه قدرتها الاسمية في الشمس التي قاسها حساس اللوحة، ' +
      'مع تصحيح حرارة الألواح، فلا تُحسب الأيام الغائمة ضدها. ',
    explainTypical:
      'بدون حساس للشمس يُقارن الإنتاج باليوم النموذجي من PVGIS لهذا الشهر، لذا قد يبدو الطقس وكأنه عطل. ',
    explainStrings: 'تُقارن السلاسل في نفس اللحظات، بافتراض أنها بنفس الألواح وفي نفس الاتجاه.',
    findings,
  },
  devices: {
    title: 'الأجهزة',
    subtitle: 'الإنفرترات أو العدادات في الموقع التي ترسل القراءات إلى Renewable Buddy.',
    keyFor: (name: string) => `مفتاح ${name}`,
    keyOnce: 'انسخه إلى الجهاز الآن. لأسباب أمنية لا يتم حفظه ولن يظهر مرة أخرى.',
    copyKey: 'نسخ المفتاح',
    example: 'يرسل الجهاز القراءات بهذا الشكل (حتى 500 في المرة):',
    saved: 'حفظت المفتاح',
    colName: 'الاسم',
    colId: 'معرّف الجهاز',
    colStatus: 'الحالة',
    colLast: 'آخر قراءة',
    colBattery: 'البطارية',
    batteryCapacity: (kwh: string) => `${kwh} kWh`,
    batteryHelp: 'السعة القابلة للاستخدام كما يبلّغ عنها الإنفرتر',
    colActions: 'إجراءات',
    active: 'يعمل',
    disabled: 'معطّل',
    never: 'أبدًا',
    disable: 'تعطيل',
    enable: 'تفعيل',
    newKey: 'مفتاح جديد',
    deleteWithData: 'حذف مع بياناته',
    remove: 'إزالة',
    add: 'إضافة جهاز',
    idPlaceholder: 'عنوان MAC أو الرقم التسلسلي',
    nameOptional: 'الاسم (اختياري)',
    namePlaceholder: 'إنفرتر السطح',
    addButton: 'إضافة الجهاز',
    guideLink: 'كيف توصّل جهازًا',
  },
  guide: {
    title: 'توصيل جهاز',
    intro:
      'ترسل الإنفرترات والعدادات ولوحات المراقبة قراءاتها إلى Renewable Buddy عبر الإنترنت. جهّز جهازك في أربع خطوات.',
    copy: 'نسخ الكود',
    add: {
      title: 'أضف الجهاز إلى مشروع',
      body: 'افتح المشروع الذي يتبعه الجهاز، وفي قسم الأجهزة أدخل معرّفه (عنوان MAC أو الرقم التسلسلي) واسمًا اختياريًا، ثم اختر «إضافة الجهاز».',
      link: 'اذهب إلى مشروعاتك',
    },
    key: {
      title: 'احفظ مفتاح الجهاز',
      body: 'سيعرض Renewable Buddy بعد ذلك مفتاح الجهاز، ويبدأ بـ rbd_. يظهر المفتاح مرة واحدة فقط، فاحفظه على الجهاز الآن، في ذاكرة الفلاش مثلًا. إذا ضاع، اختر «مفتاح جديد» بجانب الجهاز، ويتوقف المفتاح القديم عن العمل فورًا.',
      tip: '«تعطيل» يوقف إرسال القراءات من الجهاز دون حذف ما أرسله من قبل.',
    },
    send: {
      title: 'أرسل القراءات',
      body: 'يرسل الجهاز قراءاته إلى هذا العنوان، ومعها مفتاحه في ترويسة (header):',
      address: 'العنوان',
      headers: 'الترويسات',
      examples: 'ابدأ من أحد هذه الأمثلة، واستبدل الأرقام التجريبية بقيم الإنفرتر لديك:',
    },
    check: {
      title: 'تأكد أنه يعمل',
      body: 'بعد أول إرسال، يظهر الوقت في عمود «آخر قراءة» للجهاز، وتظهر القدرة الحالية في صفحة المشروع خلال دقيقة أو اثنتين.',
      none: 'لا يظهر شيء؟ تأكد أن المفتاح صحيح وأن الجهاز «يعمل»، وراجع رد الخادم (بالأسفل).',
    },
    fields: {
      title: 'محتوى القراءة',
      intro:
        'تحتاج كل قراءة إلى recorded_at وقياس واحد على الأقل. أرسل فقط ما يقيسه جهازك واترك الباقي؛ الحقول غير المعروفة تُرفض.',
      colField: 'الحقل',
      colUnit: 'الوحدة',
      colMeaning: 'المعنى',
      required: 'مطلوب',
      utcTime: 'توقيت UTC',
      meaning: {
        recorded_at: 'وقت أخذ القراءة، مثل 2026-12-05T10:41:00Z. لمتوسط دقيقة، استخدم بداية الدقيقة.',
        pv_power_watts: 'القدرة الشمسية التي ينتجها الإنفرتر.',
        load_power_watts: 'القدرة التي يستهلكها المنزل أو المزرعة.',
        grid_power_watts: 'القدرة من الشبكة: موجبة عند الشراء، وسالبة عند التصدير.',
        battery_soc_pct: 'شحن البطارية، من 0 إلى 100.',
        battery_voltage_v: 'جهد البطارية.',
        battery_capacity_kwh: 'السعة القابلة للاستخدام للبطارية، كما يبلّغ عنها الإنفرتر أو نظام البطارية.',
        irradiance_wm2: 'الإشعاع الشمسي على الألواح، من حساس بنفس ميل الألواح (من 0 إلى 1800).',
        panel_temp_c: 'درجة الحرارة على ظهر أحد الألواح (من −40 إلى 120).',
        strings: 'لكل سلسلة ألواح: رقمها index (من 1 حتى 24)، وجهدها voltage_v، وتيارها current_a.',
      },
      health:
        'لفحص صحة الألواح، أرسل أيضًا irradiance_wm2 وpanel_temp_c وstrings من لوحة مراقبة، وأدخل القدرة المركّبة (kWp) في المشروع.',
    },
    rules: {
      title: 'التوقيت والاعتمادية',
      items: [
        'أرسل قراءة كل دقيقة: متوسط الدقيقة، بتوقيت بدايتها. أو اجمع القراءات وأرسل حتى 500 في المرة؛ الإرسال كل 5 دقائق مناسب.',
        'اضبط ساعة الجهاز عبر NTP. القراءات التي يزيد وقتها عن 5 دقائق في المستقبل تُرفض.',
        'إذا انقطع الاتصال، احتفظ بالقراءات وأرسلها بالترتيب عند عودته. القراءات الأقدم من 7 أيام تُرفض.',
        'إعادة إرسال قراءة آمنة: القراءة التي وصل وقتها من قبل يتم تجاهلها.',
        'استمر في الإرسال ليلًا، فصفر إنتاج شمسي بيانات أيضًا.',
      ],
    },
    answers: {
      title: 'ردود الخادم',
      ok: 'تم الحفظ. يذكر الرد عدد القراءات المحفوظة، وعدد ما تم تجاهله لأنه وصل من قبل.',
      unauthorized: 'المفتاح خطأ أو الجهاز معطّل. تحقق من المفتاح، أو أنشئ مفتاحًا جديدًا.',
      invalid: 'إحدى القراءات غير صالحة، ويذكر الرد اسم الحقل. لا يُحفظ شيء من هذا الإرسال، فأصلحه بدلًا من إعادة إرساله كما هو.',
      retry: 'الخادم مشغول أو به مشكلة مؤقتة. انتظر (راجع ترويسة Retry-After) ثم أعد إرسال القراءات.',
    },
  },
  edit: {
    bothCoords: 'أدخل خط العرض وخط الطول معًا، أو اتركهما فارغين.',
    conflict: 'تم تعديل هذا المشروع من مكان آخر. أعد تحميل الصفحة وحاول مرة أخرى.',
    site: 'الموقع',
    monthlyBill: 'الفاتورة الشهرية',
    dailyUse: 'الاستهلاك اليومي (kWh، اختياري)',
    tariff: 'التعريفة',
    official: (title: string) => `${title} (رسمية)`,
    installed: 'الطاقة الشمسية المركّبة (kWp)',
    installedPlaceholder: 'اتركه فارغًا إذا لم يُركَّب بعد',
    installedHelp: 'يُستخدم لمقارنة إنتاج ألواحك بما يجب أن تنتجه.',
    location: 'المكان (خط العرض، خط الطول)',
    locationHelp: 'يعطي تقديرًا للحجم مبنيًا على شمس منطقتك.',
    pricePerKWh: 'السعر لكل kWh',
    save: 'حفظ التغييرات',
    confirmDelete: 'حذف المشروع وأجهزته وكل القراءات؟',
    delete: 'حذف',
    keep: 'إبقاء',
    deleteProject: 'حذف المشروع',
  },
}
