# MedCare

MedCare is a medicine reminder app. A patient can keep track of their medicines, and a caregiver can look after the patient.

This version has the sign up and login part working for both patients and caregivers, with a Home screen after login.

**Stack:** React Native (Expo) app -> Node.js + Express backend -> MySQL database

## What works now

- **Welcome screen:** asks the backend for the number of patients, caregivers and medicines, and shows them. "Connected to database" means all three parts are working.
- **Create Account:** the user chooses Patient or Caregiver.
  - Patient form: full name, date of birth, phone, email, password, confirm password.
  - Caregiver form: full name, phone, email, password, confirm password.
- **Login:** the user chooses Patient or Caregiver, enters email and password.
- **Home screen:** shows the user's name, email and role after login. Log out goes back to the Welcome screen.

### Rules in the Create Account form

- Full name is required.
- Email must end with `@gmail.com`.
- Phone must be exactly 11 digits.
- Password must be at least 6 characters, and the confirm password must match.
- Date of birth must be written as `YYYY-MM-DD`, must be a real date, and cannot be in the future.
- If the phone or email is already registered, the server says so.

Passwords are never saved as plain text. The backend turns them into a hash with `bcrypt` before saving.

## Folder structure

```
MedcareApp/
├── Database/
│   └── schema.sql              creates the "medcare" database (7 tables from our Lab 3 ERD) + sample data
├── Backend/
│   ├── server.js               the Express server and its API routes
│   ├── db.js                   the connection pool to MySQL
│   ├── .env.example            settings template (database password etc.)
│   └── package.json            list of backend packages
└── medcare-app/
    ├── App.js                  decides which screen to show (navigation)
    ├── config.js               the backend's address (your laptop's IP)
    └── screens/
        ├── WelcomeScreen.js
        ├── CreateAccountScreen.js
        ├── LoginScreen.js
        └── HomeScreen.js
```

## What you need installed

- Node.js (LTS version) from nodejs.org
- MySQL Server + MySQL Workbench
- Expo Go app on your Android phone, from the Play Store

## Setup

### 1. Create the database

1. Open MySQL Workbench and connect to your local server.
2. Go to File > Open SQL Script and open `Database/schema.sql`.
3. Click the lightning bolt to run the whole script.
4. Refresh the Schemas panel. You should see a `medcare` database with 7 tables.

Warning: the first line of `schema.sql` is `DROP DATABASE IF EXISTS medcare`, so running it again deletes all saved data.

### 2. Run the backend

Open a terminal in the `Backend` folder:

```
npm install
```

Make a copy of `.env.example`, name the copy `.env`, and put your MySQL password next to `DB_PASSWORD=`.

Start the server:

```
npm run dev
```

You should see:

```
MedCare server running on port 5000
Connected to MySQL database: medcare
```

Keep this terminal open. The server must stay running.

### 3. Run the app

1. Find your laptop's IP: in Command Prompt type `ipconfig` and copy the IPv4 Address under Wi-Fi (for example 192.198.0.7).
2. Open `medcare-app/config.js` and put your IP in it:

```
export const API_URL = 'http://YOUR_IP:5000';
```

3. Open a second terminal in the `medcare-app` folder:

```
npm install
npx expo start
```

4. A QR code appears. Open Expo Go on your phone and scan it.

Your phone and laptop must be on the same Wi-Fi. If you change Wi-Fi (for example at university), your IP changes, so update `config.js` again.

## API routes

| Route | Method | What it does |
|-------|--------|--------------|
| `/api/health` | GET | Checks that the server is running. Returns `{"status":"ok"}`. |
| `/api/welcome` | GET | Returns the number of patients, caregivers and medicines from MySQL. |
| `/api/register` | POST | Creates a patient or caregiver account. Sends `role`, `full_name`, `phone`, `email`, `password` (and `date_of_birth` for patients). |
| `/api/login` | POST | Checks email and password for the chosen `role`. Returns the user's `id`, `full_name`, `email` and `role`. |

Status codes used: 201 (created), 400 (form is incomplete), 401 (wrong email or password), 409 (phone or email already registered), 500 (server error).

## How it works

**Welcome screen**

1. The app opens and `useEffect` runs `loadWelcome()`.
2. `loadWelcome()` sends a request with `fetch()` to `http://YOUR_IP:5000/api/welcome`.
3. Express receives it in `server.js` and runs three `SELECT COUNT(*)` queries through the connection pool in `db.js`.
4. The server sends the results back as JSON.
5. The app saves the JSON in state with `setData()`, and the screen redraws with the numbers.

**Create Account**

1. The form checks the data first (name, email, phone, password, date of birth).
2. `fetch()` sends the data with POST to `/api/register`, together with the chosen role.
3. The server checks the data again, turns the password into a hash with `bcrypt`, and saves a new row in the `patient` or `caregiver` table.
4. The app shows "Account created" and opens the Login screen.

**Login**

1. `fetch()` sends the role, email and password with POST to `/api/login`.
2. The server finds the user by email in the `patient` or `caregiver` table.
3. `bcrypt.compare()` checks the typed password against the saved hash.
4. If it matches, the server sends back the user's basic info (never the hash) and the app opens the Home screen.

## Why these choices

- **Why a backend?** The app never talks to MySQL directly. The database password stays on the server, and the server decides what each user may do.
- **Why `.env`?** So the database password is not written in the code. `.env` is kept out of the shared project files.
- **Why not `localhost` in the app?** On the phone, `localhost` means the phone itself. The app needs the laptop's IP to reach the server running on the laptop.
- **Why a hash for passwords?** If someone sees the database, they still cannot read the real passwords.

## If something goes wrong

- **Access denied for user 'root':** wrong password in `.env`.
- **Unknown database 'medcare':** you have not run `schema.sql` yet (Setup step 1).
- **The app says "Could not reach the server":**
  1. Check that the backend terminal is still running.
  2. Check the IP in `config.js`.
  3. Phone and laptop must be on the same Wi-Fi.
  4. Open `http://YOUR_IP:5000/api/health` in your phone's browser. If it does not open, Windows Firewall may be blocking Node.js.
- **"refused to connect" in the browser:** nothing is running on port 5000, so start the backend. **"took too long to respond":** the firewall or the router is blocking it.
- **Red screen "Unable to resolve module ./screens/...":** a screen file is missing or its name is spelled differently from the import in `App.js`.
- **Expo Go says the project is incompatible:** update Expo Go from the Play Store.
- **University Wi-Fi blocks the connection:** use your phone's hotspot and connect the laptop to it.

## Not built yet

- Add medicine and today's doses
- Reminders and the Taken / Skip / Delay buttons
- Missed-dose alerts to the caregiver
- Linking a caregiver to a patient