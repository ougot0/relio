# Réponse à Apple — Guideline 2.1 (Information Needed)

À coller dans App Store Connect → Distribution → Vérification de l'app (« App Review ») → **Répondre**,
et aussi dans Version → **Informations de vérification de l'app → Remarques**.
Le mot de passe du compte démo n'est pas écrit ici (il est donné dans la discussion) : remplacer `[MOT DE PASSE]`.

---

Hello,

Thank you for your review. Please find the requested information below. A screen recording made on an iPhone running the latest iOS is attached.

**1. Screen recording**
Attached. It shows: launching the app, account creation and sign-in (email, Sign in with Apple, Google), creating a company, the invitation code, real-time messaging, reporting a message and blocking a member (long press on a message → "Signaler" / "Bloquer"), the moderation screen for managers (Profile → "Messages signalés"), the library, tasks, and account deletion (Profile → "Supprimer mon compte").

**2. Purpose and target audience**
Relio is an internal workspace for small businesses and their employees (bakeries, restaurants, coffee shops, hair salons, plumbers, electricians, hotels, shops…). It replaces scattered WhatsApp groups, paper notebooks and printed recipe binders. Each company gets a private, isolated space where the team shares messages, recipes and technical sheets with version history, procedures, tasks and shift handovers, daily operations (temperatures, checklists, expiry dates, stock) and a weekly production schedule. The value: everyone has the same up-to-date information, instructions are not lost between shifts, and new employees are onboarded faster.
Relio is open to any company: anyone can download the app, create a company space for free and invite colleagues with an invitation code. It is not built for one specific organization.

**3. How to access the main features**
Demo account (company manager, with sample data):
- Email: demo@relio.app
- Password: [MOT DE PASSE]
Steps: tap "Je suis une entreprise" → "J'ai déjà un compte" → sign in. You land on the "Pâtisserie Démo" workspace:
- Messages tab: channels "Général", "Pâtisserie", "Cuisine". Long press a message from "Lucas Martin" to reply, report ("Signaler") or block ("Bloquer").
- Bibliothèque tab: recipes and procedures, with version history.
- Tâches tab: tasks and handovers.
- Profile tab: members and permissions, invitation codes, "Messages signalés" (moderation), "Membres bloqués", and "Supprimer mon compte" (account deletion).
To test employee onboarding: create a new account with "Je suis un employé" and enter an invitation code generated in Profile → "Codes d'invitation" of the demo account.

**4. External services**
- Supabase (hosted in the EU): authentication, database, file storage, real-time sync.
- Anthropic Claude API (server-side, optional): reads a photo of a delivery note or shelf to suggest stock quantities; the manager reviews every line before anything is saved.
- Sign in with Apple and Google Sign-In: optional sign-in methods.
- Apple Push Notification service via Expo: notifications.
- Optional: users can connect their own Claude account (Anthropic) through an OAuth connector, so that Claude can read or create content in their workspace at the user's explicit request. Apart from the optional stock photo scan above, the app does not generate AI content.
No payment processor is used.

**5. Regional differences**
The app works the same way in all regions where it is available. The interface is in French. It is not distributed in mainland China.

**6. Regulated industry / third-party material**
Not applicable. Relio does not operate in a regulated industry and contains no protected third-party content. Food-safety logs (temperatures, expiry dates) are internal note-taking tools for the business; no certification is claimed.

**7. In-App Purchase**
None. The app is free, with no paid content or features.

**User-generated content (Guideline 1.2)**
Content is only visible to members of the same company. Users accept the usage rules when signing up (zero tolerance for objectionable content, linked from the sign-in screen and in the privacy policy). Any member can report a message and block another member; blocked members' messages are hidden immediately. Company managers are notified of each report, can delete the message and remove the member, and reports are handled within 24 hours. Users can also contact us at studioyotam@gmail.com.

Best regards,
The Relio team
