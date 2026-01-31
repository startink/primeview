# PrimeView – Online Video Streaming Platform (Semester Project)

## Project Summary
PrimeView is a multi-page web-based streaming platform UI demo developed using HTML, CSS, and JavaScript.
It supports login/logout, browsing titles, searching, filtering by genre, viewing details, managing “My List”,
and an Admin panel for managing titles (Add/Edit/Delete). Data is stored using localStorage.

## Technologies Used
- HTML5
- CSS3
- JavaScript (Vanilla)
- localStorage (for demo database + user session + My List)

## Pages
- index.html (Home)
- login.html (Login)
- browse.html (Browse titles + details modal)
- mylist.html (Saved titles)
- profile.html (User profile)
- admin.html (Admin CRUD)

## Demo Accounts
### User
- Email: demo@primeview.com
- Password: demo1234
- Role: user

### Admin
- Email: admin@primeview.com
- Password: admin1234
- Role: admin

## How to Run (VS Code)
1) Open the folder "primeview" in VS Code
2) Install the "Live Server" extension
3) Right-click index.html -> "Open with Live Server"

## Important Notes
- This is a front-end semester project demo.
- No real streaming and no real backend database is used.
- The system simulates database and authentication using localStorage.

## Reset (if needed)
If you want to reset the system:
- Open browser DevTools -> Application -> Local Storage
- Clear keys starting with "pv_"
