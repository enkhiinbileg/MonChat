# Facebook Advanced Access Авах Заавар

## Юу вэ Advanced Access?

Facebook App-ын **Standard Access** нь зөвхөн хязгаарлагдмал функцүүдийг ашиглах боломжтой. **Advanced Access** авснаар та дараах зүйлсийг хийх боломжтой болно:

- ✅ Instagram Direct Messages унших, илгээх
- ✅ Facebook Messenger-ээр автомат хариулт илгээх
- ✅ Олон хэрэглэгчтэй ажиллах (100+ хүн)
- ✅ Бизнес автоматжуулалт бүрэн ашиглах

---

## Алхам 1: Meta App Dashboard руу орох

1. **https://developers.facebook.com/apps** руу орно
2. Өөрийн App-аа сонгоно (эсвэл шинээр үүсгэнэ)
3. Зүүн талын цэснээс **"Use Cases"** → **"Customize"** дарна

---

## Алхам 2: Шаардлагатай Permissions сонгох

**Instagram Messaging**-д зориулж:
- `instagram_basic`
- `instagram_manage_messages` ⭐ (Энэ нь Advanced Access шаардана)
- `instagram_manage_insights`
- `pages_messaging` (Facebook Messenger-д)
- `pages_read_engagement`

**Facebook Messenger**-д зориулж:
- `pages_messaging` ⭐
- `pages_manage_metadata`
- `pages_read_engagement`

---

## Алхам 3: Advanced Access хүсэлт илгээх

### 3.1 App Review хэсэг рүү орох
1. Зүүн цэснээс **"App Review"** → **"Permissions and Features"** сонгоно
2. Доорх permissions-уудыг олж, **"Request Advanced Access"** товчийг дарна:
   - `instagram_manage_messages`
   - `pages_messaging`

### 3.2 Шаардлагатай мэдээлэл бөглөх

Facebook танаас дараах зүйлсийг асууна:

#### A. App-ын тайлбар
```
Энэ бол автомат хариулт өгөх chatbot систем юм. 
Хэрэглэгчид Instagram болон Facebook Messenger-ээр 
асуулт асуухад бид автоматаар хариулт өгнө.
```

#### B. Яагаад энэ permission хэрэгтэй вэ?
```
Бид хэрэглэгчдийн мессежийг унших, автомат хариулт 
илгээх шаардлагатай. Энэ нь манай бизнесийн үндсэн 
функц юм.
```

#### C. Screen Recording эсвэл Screenshots
**Маш чухал!** Та дараах зүйлсийг харуулах хэрэгтэй:

1. **Login Process** - Хэрэглэгч хэрхэн Facebook/Instagram холбох
2. **Message Flow** - Мессеж ирэх, автомат хариулт илгээх
3. **Settings Page** - Холболт тохируулах хэсэг

**Жишээ бичлэг:**
- Браузер дээрээ https://localhost:3000 нээнэ
- Settings → Facebook холбох
- Live Chat → Мессеж харах
- Automation → Flow үүсгэх, туршиж үзэх

### 3.3 Privacy Policy болон Terms of Service

Facebook **Privacy Policy URL** шаардана. Та дараах загварыг ашиглаж болно:

**Хялбар Privacy Policy:**
```markdown
# Privacy Policy

Бид таны мэдээллийг зөвхөн chatbot үйлчилгээ үзүүлэхэд ашиглана.
Бид таны мессежийг гуравдагч этгээдэд дамжуулахгүй.

Холбоо барих: [таны имэйл]
```

Үүнийг GitHub Pages эсвэл өөр хаана нэгтээ байршуулж, URL-ийг App Settings-д оруулна.

---

## Алхам 4: Business Verification (Шаардлагатай бол)

Хэрэв таны App том бол Facebook **Business Verification** шаардаж магадгүй:

1. **Business Manager** үүсгэх (https://business.facebook.com)
2. Компанийн баримт бичиг оруулах:
   - Бизнесийн регистрийн гэрчилгээ
   - Утасны дугаар
   - Албан ёсны хаяг
3. Шалгалт 2-5 хоног үргэлжилнэ

---

## Алхам 5: Хүлээх ба Шалгах

- ⏱ **Хариу хүлээх хугацаа:** 1-7 хоног
- 📧 **Имэйл шалгах:** Facebook имэйлээр хариу илгээнэ
- ✅ **Зөвшөөрөгдвөл:** Permissions автоматаар идэвхжинэ
- ❌ **Татгалзвал:** Шалтгааныг унших, засаад дахин илгээх

---

## Түгээмэл Асуулт

### Q: Яагаад миний хүсэлтийг татгалзсан бэ?
**A:** Дараах шалтгаанууд байж болно:
- Screen recording тодорхойгүй байсан
- Privacy Policy байхгүй
- App-ын зорилго ойлгомжгүй
- Business Verification хийгдээгүй

### Q: Standard Access-аар юу хийж болох вэ?
**A:** 
- Зөвхөн өөрийн хувийн account-тай ажиллах
- 100 хүртэл тест хэрэглэгч
- Бүрэн функц боловч хязгаарлагдмал

### Q: Хэдэн удаа дахин хүсэлт илгээж болох вэ?
**A:** Хязгааргүй, гэхдээ асуудлаа засаад дахин оролдох хэрэгтэй.

---

## Алхам 6: Demo Mode ашиглан бичлэг хийх (ШИНЭ!)

Та өөрөө бичлэг хийхэд хялбар болгох үүднээс бид **Demo Mode** нэмсэн. Энэ горимыг ашигласнаар танд бэлэн, мэргэжлийн харагдах автоматжуулалтын жишээнүүд (flows) харагдах болно.

### Recording Steps:

1. **Demo Mode идэвхжүүлэх:**
   - **Settings** (Тохиргоо) цэс рүү орно.
   - Хамгийн доор байх **"Demo Mode"** хэсгээс **"Идэвхжүүлэх"** товчийг дарна.

2. **Automation (Автоматжуулалт) харуулах:**
   - Зүүн цэснээс **Automation** руу орно.
   - Тэнд "Customer Support Bot (Demo)" эсвэл "Order Confirmation (Demo)" гэсэн бэлэн flows харагдах болно.
   - Аль нэгийг нь нээж, доторх node-уудыг харуулна.
   - **"Цэгцлэх" (Auto-layout)** товчийг дарж хэрхэн ажиллаж байгааг харуулна.

3. **Live Chat харуулах:**
   - Зүүн цэснээс **Live Chat** руу орж, ирсэн мессежүүдэд хэрхэн хариулж байгааг харуулна.

4. **Settings харуулах:**
   - Facebook/Instagram холбох хэсгийг харуулаад бичлэгээ дуусгана.

### Бичлэг хийхэд анхаарах зүйлс:
- Бичлэг маш тодорхой, хэт хурдан биш байх хэрэгтэй.
- Дуу оруулах албагүй, гэхдээ юу хийж байгаагаа харуулсан байх ёстой.
- Браузерын URL хэсэгт `https://localhost:3000` харагдаж байх нь зүгээр.

---

## Алхам 7: App Review Template (English)

Meta-д илгээх тайлбар текстүүд (App Usage Description). Эдгээрийг шууд copy-paste хийж ашиглаарай:

### 1. `pages_show_list`
**Description:**
"This permission is required to display a list of Facebook Pages managed by the user within our application dashboard. The user selects a specific page from this list to connect it to the MonChat platform. Once connected, MonChat enables automation features for that specific page. We do not use this data for any other purpose than allowing the user to select the page they wish to manage."

### 2. `pages_messaging`
**Description:**
"This permission is essential for the core functionality of MonChat. It allows our application to sending automated replies (chat flows) configured by the business owner to their customers. Additionally, it enables the 'Live Chat' feature, where business owners can view and manually reply to customer messages directly from the MonChat interface. Without this permission, the app cannot facilitate any communication between the page and its subscribers."

### 3. `pages_manage_metadata`
**Description:**
"MonChat uses this permission to subscribe our webhook to the specific Facebook Page selected by the user. Webhooks are critical for receiving real-time updates when a customer sends a message to the page, triggering the automated flows or appearing in the Live Chat inbox immediately. We use this solely to maintain the active connection required for automation."

### 4. `instagram_manage_messages`
**Description:**
"This permission allows MonChat to replicate its Facebook Messenger automation features for Instagram Direct Messages. It enables the app to receive incoming DMs via webhooks and send automated replies or manual responses from the dashboard. This ensures a unified inbox experience for businesses managing both Facebook and Instagram communications."

---

## Алхам 8: Video Recording Checklist (Дүгнэлт)

Бичлэг хийхдээ дараах дарааллыг баримтална уу:

1.  **Start:** `localhost:3000` руу нэвтрээгүй үеэс эхэлнэ.
2.  **Login:** "Connect Facebook" дарж, Permissions зөвшөөрч байгааг харуулна (`pages_show_list` шаардлага).
3.  **Select Page:** Хуудсаа сонгож холбоно.
4.  **Automation:** "Order Confirmation (Demo)" урсгалыг нээж, хадгална.
5.  **Live Demo:**
    *   `Preview` товчийг дарна.
    *   "order" гэж бичиж, хариуг нь харуулна (`pages_messaging` шаардлага).
    *   **Live Chat** цэс рүү орж, мессежүүд харагдаж байгааг харуулна.
6.  **End:** Тохиргоо хэсгийг харуулаад дуусгана.

---

## Туслах Холбоосууд

- 📚 [Facebook App Review Guide](https://developers.facebook.com/docs/app-review)
- 📱 [Instagram Messaging Permissions](https://developers.facebook.com/docs/messenger-platform/instagram)
- 🔐 [Business Verification](https://www.facebook.com/business/help/2058515294227817)

---

## Хурдан Эхлэх (Development Mode)

Хэрэв та зөвхөн туршилт хийх бол:

1. **Development Mode**-оор үлдээх
2. **Test Users** нэмэх (App Roles → Test Users)
3. 100 хүртэл хэрэглэгчтэй ажиллах боломжтой
4. Бүх функц ажиллана, гэхдээ зөвхөн test users-д

**Test User нэмэх:**
- App Dashboard → Roles → Test Users
- "Add Test Users" дарна
- Тэдний Facebook/Instagram account-аар холбогдоно

---

Амжилт хүсье! 🚀 Advanced Access авсны дараа таны MonChat бүрэн хүчин чадлаараа ажиллах болно!
