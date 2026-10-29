import 'app_strings.dart';

/// Localized strings for Round 3 (live servers, error and empty states, sell confirmations, polish).
/// Every getter starts with `rt` to prevent collisions.
extension Round3Strings on AppStrings {
  String _t(String en, String hi, String mr) {
    switch (language) {
      case AppLanguage.en:
        return en;
      case AppLanguage.hi:
        return hi;
      case AppLanguage.mr:
        return mr;
    }
  }

  // Task 1: Problem and retry
  String get rtRetry => _t('Try again', 'फिर कोशिश करें', 'पुन्हा प्रयत्न करा');

  // Task 2: Empty shop
  String get rtNoProduceListed => _t(
        'No produce is listed yet',
        'अभी कोई वनोपज सूचीबद्ध नहीं है',
        'अद्याप कोणतीही वनोपज नोंदवलेली नाही',
      );
  String get rtNoProduceListedBody => _t(
        'Gram Sabhas and CFR holders from the pilot villages will list their produce here.',
        'पायलट गाँवों की ग्रामसभाएँ और सीएफआर धारक यहाँ अपनी वनोपज सूचीबद्ध करेंगे।',
        'पायलट गावांमधील ग्रामसभा आणि सीएफआर धारक येथे आपली वनोपज नोंदवतील.',
      );
  String get rtCreateAccount => _t('Create an account', 'खाता बनाएँ', 'खाते तयार करा');
  String get rtListProduce => _t('List your produce', 'अपनी वनोपज सूचीबद्ध करें', 'तुमची वनोपज नोंदवा');
  String get rtNoCategoriesTitle => _t(
        'No categories available',
        'कोई श्रेणी उपलब्ध नहीं है',
        'कोणताही वर्ग उपलब्ध नाही',
      );
  String get rtNoCategoriesBody => _t(
        'Categories will appear as soon as produce is listed.',
        'जैसे ही वनोपज सूचीबद्ध होगी, श्रेणियाँ दिखाई देंगी।',
        'वनोपज नोंदवली जाताच वर्ग दिसू लागतील.',
      );
  String get rtNoCategoryProduceTitle => _t(
        'No produce in this category',
        'इस श्रेणी में कोई वनोपज नहीं है',
        'या वर्गात कोणतीही वनोपज नाही',
      );
  String get rtNoCategoryProduceBody => _t(
        'Check back soon or explore other categories.',
        'जल्द ही पुनः देखें या अन्य श्रेणियाँ देखें।',
        'लवकरच पुन्हा पहा किंवा इतर वर्ग पहा.',
      );

  // Task 3: Sell form confirmations and honesty
  String get rtSustainableCheckbox => _t(
        'I confirm this produce was collected sustainably from my community forest',
        'मैं पुष्टि करता हूँ कि यह वनोपज मेरे सामुदायिक वन से संधारणीय रूप से एकत्र की गई है',
        'मी पुष्टी करतो की ही वनोपज माझ्या सामूहिक वनातून शाश्वत पद्धतीने गोळा केली आहे',
      );
  String get rtSustainableError => _t(
        'Please confirm sustainable collection to publish',
        'कृपया प्रकाशित करने के लिए संधारणीय संग्रह की पुष्टि करें',
        'कृपया प्रकाशित करण्यासाठी शाश्वत संकलनाची पुष्टी करा',
      );
  String get rtTakeDownListing => _t('Take down', 'हटाएँ', 'काढून घ्या');
  String get rtTakeDownConfirmTitle => _t(
        'Take down this listing?',
        'क्या इस सूची को हटाना चाहते हैं?',
        'ही नोंद काढून घ्यायची का?',
      );
  String get rtTakeDownConfirmBody => _t(
        'This will hide the listing from buyers. You can reactivate it later.',
        'यह खरीदारों से सूची को छिपा देगा। आप इसे बाद में फिर से सक्रिय कर सकते हैं।',
        'हे खरेदीदारांपासून नोंद लपवेल. तुम्ही नंतर ती पुन्हा सक्रिय करू शकता.',
      );
  String get rtAppPictureNote => _t(
        'Your listing uses the product picture of the app.',
        'आपकी सूची में ऐप की उत्पाद छवि का उपयोग होता है।',
        'तुमच्या नोंदीसाठी ॲपमधील उत्पादनाचे छायाचित्र वापरले जाईल.',
      );

  // Common empty states
  String get rtNoOrdersTitle => _t('No orders yet', 'अभी कोई ऑर्डर नहीं है', 'अद्याप कोणतेही ऑर्डर्स नाहीत');
  String get rtNoOrdersBody => _t(
        'Orders you place or receive will appear here.',
        'आपके द्वारा किए गए या प्राप्त ऑर्डर यहाँ दिखाई देंगे।',
        'तुम्ही दिलेले किंवा आलेले ऑर्डर्स येथे दिसतील.',
      );
  String get rtNoMessagesTitle => _t('No messages yet', 'अभी कोई संदेश नहीं है', 'अद्याप कोणतेही संदेश नाहीत');
  String get rtNoMessagesBody => _t(
        'Notifications about your orders and trade will appear here.',
        'आपके ऑर्डर और व्यापार से जुड़ी सूचनाएँ यहाँ दिखाई देंगी।',
        'तुमच्या ऑर्डर्स आणि व्यवहारांच्या सूचना येथे दिसतील.',
      );
  String get rtNoBarterTitle => _t('No barter offers yet', 'अभी कोई प्रस्ताव नहीं है', 'अद्याप कोणतेही प्रस्ताव नाहीत');
  String get rtNoBarterBody => _t(
        'Barter exchange offers with other members will appear here.',
        'अन्य सदस्यों के साथ वस्तु-विनिमय प्रस्ताव यहाँ दिखाई देंगे।',
        'इतर सदस्यांसोबतचे वस्तुविनिमय प्रस्ताव येथे दिसतील.',
      );
  String get rtNoJobsTitle => _t('No delivery jobs right now', 'अभी कोई डिलीवरी कार्य नहीं है', 'सध्या कोणतीही डिलिव्हरी कामे नाहीत');
  String get rtNoJobsBody => _t(
        'Check back soon for new pickup and delivery jobs.',
        'नई डिलीवरी कार्यों के लिए जल्द ही पुनः देखें।',
        'नवीन डिलिव्हरी कामांसाठी लवकरच पुन्हा तपासा.',
      );
}
