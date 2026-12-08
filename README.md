# StudyHive (INFR3120 Fall26 Project, Part 2: Final Release)

StudyHive is a web app where university students create and find study sessions (course, topic, location, date/time, capacity). Students register and log in, then create, edit and delete their own sessions.

Live site: https://infr3120-fall26-project-9g4o.onrender.com

Yusuf abdurahman video: https://youtu.be/g4k1O3ol2ZA

Isaiah Olokude video + live demo: https://docs.google.com/videos/u/0/d/1sY7xlA7b17RULpjl5HIdjhKSiqVsG7L7jCbOrbMPOLU/play?usp=chrome_extension_sharing

GitHub repository: https://github.com/yusufabdurahman/INFR3120-Fall26-Project

## Features in this release

Register and Login pages, with accounts saved in MongoDB Atlas (passwords are hashed with bcrypt, never stored as plain text)

Navigation bar shows only Login when logged out, and only Logout when logged in

Create, Edit and Delete study sessions, all protected so you must be logged in

Only the user who created a session can edit or delete it

Home page table of all study sessions that anyone can view

Responsive design that works on phones

## Tech stack

Node.js, Express (project made with express-generator, EJS view engine), MongoDB Atlas with Mongoose, express-session with connect-mongo for login sessions, bcryptjs for password hashing

## Run locally

Step 1: Run `npm install`

Step 2: Create a file named `.env` in the project folder with these three lines (never commit `.env`)

`MONGODB_URI=your Atlas connection string`

`SESSION_SECRET=any long random text`

`PORT=3000`

Step 3: Run `npm start`, then open http://localhost:3000

## Deploy (Render)

Step 1: Push the repo to GitHub

Step 2: On Render choose New, then Web Service, and connect the repo

Step 3: Set the build command to `npm install` and the start command to `npm start`

Step 4: In the Environment tab add `MONGODB_URI` and `SESSION_SECRET`

Step 5: In Atlas under Network Access, allow access from anywhere (0.0.0.0/0)

## How login works

Register: the form posts to `/register`, the password is hashed with bcrypt and the new user is saved in the `users` collection.

Login: the form posts to `/login`, bcrypt compares the typed password with the saved hash, and if it matches the user id is stored in a session.

Sessions: express-session gives the browser a cookie, and connect-mongo stores the session data in MongoDB so users stay logged in.

Protection: the `requireLogin` middleware in `middleware/auth.js` sits in front of every create, edit and delete route and sends visitors who are not logged in to `/login`.

## Project structure

`app.js` is the Express setup, MongoDB connection, sessions and routes

`bin/www` starts the server (from express-generator)

`models/user.js` is the Mongoose schema for a user

`models/session.js` is the Mongoose schema for a study session

`middleware/auth.js` is the requireLogin check

`routes/index.js` is the home page that lists sessions

`routes/auth.js` is register, login and logout

`routes/sessions.js` is create, edit and delete

`views/` holds the EJS templates (`partials/` holds the header with the navigation bar and the footer)

`public/` holds the CSS and logo

## Code sources and citations

`bin/www`, the middleware setup in `app.js`, and `views/error.ejs` are from the express-generator template (Express team, https://expressjs.com/en/starter/generator.html), which is the required project starter.

Libraries used through npm, each used as documented by its authors: express (https://expressjs.com), mongoose (https://mongoosejs.com), ejs (https://ejs.co), express-session (https://github.com/expressjs/session), connect-mongo (https://github.com/jdesboeufs/connect-mongo), bcryptjs (https://github.com/dcodeIO/bcrypt.js), dotenv (https://github.com/motdotla/dotenv).

Fonts Inter and Poppins are loaded from Google Fonts (https://fonts.google.com).

Express, EJS and Mongoose patterns follow the course lectures.

The logo is original artwork made by our team. No external images or logos were used.

Claude (an AI assistant made by Anthropic) was used to help write and comment parts of the code. Our team reviewed the code and can explain how it works.

## Team contributions

See `INFR3120_Part1_Project_Idea_and_Contributions.docx` in this repository.
