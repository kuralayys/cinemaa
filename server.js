const express = require("express");

const session = require("express-session");

const fs = require("fs");

const path = require("path");

const bcrypt = require("bcrypt");

const app = express();

app.use(express.urlencoded({ extended: true }));

app.use(session({

  secret: "cinema-secret-key",

  resave: false,

  saveUninitialized: true

}));

/* ---------------- USERS ---------------- */

let users = [

  {

    id: 1,

    username: "admin",

    email: "admin@cinema.com",

    password: bcrypt.hashSync("admin123", 10),

    role: "admin"

  }

];

/* ---------------- MOVIES ---------------- */

let movies = [

  { id: 1, title: "Мстители: Финал", rating: 9.2, price: 2500, sessions: ["18:00", "20:00", "22:00"] },

  { id: 10, title: "Пассажир", rating: 7.8, price: 2100, sessions: ["18:00", "21:00"] },

  { id: 11, title: "Грязные деньги", rating: 8.0, price: 2300, sessions: ["17:00", "20:00"] },

  { id: 3, title: "Бэтмен", rating: 8.7, price: 2400, sessions: ["16:00", "19:00", "22:00"] },

  { id: 4, title: "Астрал: Последний ключ", rating: 7.0, price: 2200, sessions: ["18:00", "20:00", "22:00"] },

  { id: 5, title: "Аватар: Путь воды", rating: 8.8, price: 3200, sessions: ["15:00", "18:00", "21:00"] },

  { id: 6, title: "Клинок рассекающий демонов", rating: 9.1, price: 3000, sessions: ["14:00", "17:00", "20:00"] },

  { id: 12, title: "Следствие ведут овечки", rating: 7.5, price: 1900, sessions: ["16:00", "19:00"] },

  { id: 7, title: "Дьявол носит Prada 2", rating: 8.4, price: 2600, sessions: ["18:00", "20:00", "22:00"] },

  { id: 13, title: "Майкл", rating: 8.3, price: 2500, sessions: ["18:30", "21:30"] },

  { id: 8, title: "Өш 2", rating: 8.1, price: 2300, sessions: ["17:00", "20:00", "22:00"] },

  { id: 9, title: "Маңғыстау Экспресі", rating: 8.6, price: 2800, sessions: ["16:00", "19:00", "21:00"] }

];

/* ---------------- CINEMAS ---------------- */

const cinemas = {

  Mega: "Mega Park, Алматы",

  City: "Dostyk Cinema, Алматы",

  Almaty: "Lumiera Cinema, ЦУМ, Алматы"

};

/* ---------------- SEATS ---------------- */

const seats = [

  ["A1","A2","A3","A4","A5","A6"],

  ["B1","B2","B3","B4","B5","B6"],

  ["C1","C2","C3","C4","C5","C6"],

  ["VIP1","VIP2","VIP3","VIP4","VIP5","VIP6"]

];

/* ---------------- STYLE ---------------- */

const pageStyle = `

<style>

body { 

  background: linear-gradient(135deg, #1c0505 0%, #2b110c 50%, #170404 100%); 

  color: #f5f0eb; 

  font-family: system-ui; 

  text-align: center; 

  padding: 40px 20px; 

}

.card { 

  background: rgba(46, 17, 13, 0.7); 

  padding: 25px; 

  margin: 25px auto; 

  border-radius: 18px; 

  width: 420px; 

  border: 1px solid #542218; 

}

button { 

  background: #a82316; 

  color: #fff; 

  border: none; 

  padding: 10px 20px; 

  border-radius: 8px; 

  cursor: pointer; 

}

input { padding: 10px; width: 250px; margin: 5px; }

a { color: #ff5252; text-decoration: none; }

</style>

`;

/* ---------------- AUTH MIDDLEWARE ---------------- */

function isAuth(req,res,next){

  if(!req.session.user) return res.redirect("/login");

  next();

}

function isAdmin(req,res,next){

  if(!req.session.user || req.session.user.role !== "admin"){

    return res.send("Admin only");

  }

  next();

}

/* ---------------- HOME + SEARCH ---------------- */

app.get("/", (req,res)=>{

  const search = req.query.search || "";

  let filtered = movies

    .filter(m => m.title.toLowerCase().includes(search.toLowerCase()))

    .sort((a,b)=>b.rating-a.rating);

  res.send(`

  ${pageStyle}

  <h1>🎬 CINEMA PRO MAX</h1>

  ${req.session.user ? `

    <p>👤 ${req.session.user.username} | <a href="/logout">Logout</a></p>

    ${req.session.user.role === "admin" ? `<a href="/admin">Admin Panel</a>` : ""}

  ` : `<a href="/login">Login</a> | <a href="/register">Register</a>`}

  <form>

    <input name="search" placeholder="Search movie">

    <button>Search</button>

  </form>

  ${filtered.map(m=>`

    <div class="card">

      <h2>${m.title}</h2>

      <p>⭐ ${m.rating}</p>

      <p>💰 ${m.price} ₸</p>

      <form method="POST" action="/movie">

        <input type="hidden" name="id" value="${m.id}">

        <button>Select</button>

      </form>

    </div>

  `).join("")}

  `);

});

/* ---------------- SELECT MOVIE ---------------- */

app.post("/movie",(req,res)=>{

  req.session.movie = movies.find(m=>m.id==req.body.id);

  res.redirect("/cinema");

});

/* ---------------- CINEMA ---------------- */

app.get("/cinema",isAuth,(req,res)=>{

  res.send(`

  ${pageStyle}

  <h1>Select Cinema</h1>

  <form method="POST" action="/cinema">

    <button name="cinema" value="Mega">Mega</button>

    <button name="cinema" value="City">City</button>

    <button name="cinema" value="Almaty">Almaty</button>

  </form>

  `);

});

app.post("/cinema",(req,res)=>{

  req.session.cinema = req.body.cinema;

  res.redirect("/session");

});

/* ---------------- SESSION ---------------- */

app.get("/session",(req,res)=>{

  const movie = req.session.movie;

  if(!movie) return res.redirect("/");

  res.send(`

  ${pageStyle}

  <h1>Session</h1>

  ${movie.sessions.map(t=>`

    <form method="POST" action="/session">

      <button name="time" value="${t}">${t}</button>

    </form>

  `).join("")}

  `);

});

app.post("/session",(req,res)=>{

  req.session.time = req.body.time;

  res.redirect("/seats");

});

/* ---------------- SEATS ---------------- */

app.get("/seats",(req,res)=>{

  const movie = req.session.movie;

  const cinema = req.session.cinema;

  res.send(`

  ${pageStyle}

  <h1>Seats</h1>

  ${seats.map(row=>`

    <div>

      ${row.map(s=>`

        <form method="POST" action="/seat" style="display:inline;">

          <input type="hidden" name="seat" value="${s}">

          <button>${s}</button>

        </form>

      `).join("")}

    </div>

  `).join("")}

  `);

});

app.post("/seat",(req,res)=>{

  req.session.seat = req.body.seat;

  res.redirect("/payment");

});

/* ---------------- PAYMENT ---------------- */

app.get("/payment",(req,res)=>{

  const m = req.session.movie;

  res.send(`

  ${pageStyle}

  <h1>Payment</h1>

  <p>${m.title}</p>

  <form method="POST" action="/pay">

    <input name="email" placeholder="Email">

    <input name="card" placeholder="Card">

    <button>Pay</button>

  </form>

  `);

});

app.post("/pay",(req,res)=>{

  const ticket = {

    email:req.body.email,

    movie:req.session.movie.title,

    cinema:req.session.cinema,

    seat:req.session.seat,

    time:req.session.time

  };

  fs.appendFileSync("tickets.txt", JSON.stringify(ticket)+"\n");

  req.session.destroy();

  res.send("Paid successfully");

});

/* ---------------- AUTH ---------------- */

app.get("/register",(req,res)=>{

  res.send(`

  ${pageStyle}

  <h1>Register</h1>

  <form method="POST">

    <input name="username">

    <input name="email">

    <input name="password">

    <button>Register</button>

  </form>

  `);

});

app.post("/register",async(req,res)=>{

  const hash = await bcrypt.hash(req.body.password,10);

  users.push({

    id:Date.now(),

    username:req.body.username,

    email:req.body.email,

    password:hash,

    role:"user"

  });

  res.redirect("/login");

});

app.get("/login",(req,res)=>{

  res.send(`

  ${pageStyle}

  <h1>Login</h1>

  <form method="POST">

    <input name="email">

    <input name="password">

    <button>Login</button>

  </form>

  `);

});

app.post("/login",async(req,res)=>{

  const user = users.find(u=>u.email===req.body.email);

  if(!user) return res.send("No user");

  const ok = await bcrypt.compare(req.body.password,user.password);

  if(!ok) return res.send("Wrong password");

  req.session.user = user;

  res.redirect("/");

});

app.get("/logout",(req,res)=>{

  req.session.destroy(()=>res.redirect("/"));

});

/* ---------------- ADMIN CRUD ---------------- */

app.get("/admin",isAdmin,(req,res)=>{

  res.send(`

  ${pageStyle}

  <h1>ADMIN PANEL</h1>

  <a href="/admin/add">Add Movie</a>

  ${movies.map(m=>`

    <div class="card">

      <h2>${m.title}</h2>

      <a href="/admin/edit/${m.id}">Edit</a>

      <form method="POST" action="/admin/delete/${m.id}">

        <button>Delete</button>

      </form>

    </div>

  `).join("")}

  `);

});

app.get("/admin/add",isAdmin,(req,res)=>{

  res.send(`

  ${pageStyle}

  <h1>Add Movie</h1>

  <form method="POST">

    <input name="title">

    <input name="rating">

    <input name="price">

    <button>Add</button>

  </form>

  `);

});

app.post("/admin/add",isAdmin,(req,res)=>{

  movies.push({

    id:Date.now(),

    title:req.body.title,

    rating:Number(req.body.rating),

    price:Number(req.body.price),

    sessions:["18:00"]

  });

  res.redirect("/admin");

});

app.get("/admin/edit/:id",isAdmin,(req,res)=>{

  const m = movies.find(x=>x.id==req.params.id);

  res.send(`

  ${pageStyle}

  <form method="POST">

    <input name="title" value="${m.title}">

    <input name="rating" value="${m.rating}">

    <input name="price" value="${m.price}">

    <button>Save</button>

  </form>

  `);

});

app.post("/admin/edit/:id",isAdmin,(req,res)=>{

  const m = movies.find(x=>x.id==req.params.id);

  m.title = req.body.title;

  m.rating = Number(req.body.rating);

  m.price = Number(req.body.price);

  res.redirect("/admin");

});

app.post("/admin/delete/:id",isAdmin,(req,res)=>{

  movies = movies.filter(m=>m.id!=req.params.id);

  res.redirect("/admin");

});

/* ---------------- SERVER ---------------- */

const PORT = process.env.PORT || 3000;

app.listen(PORT,()=>{

  console.log("Server running on",PORT);

});