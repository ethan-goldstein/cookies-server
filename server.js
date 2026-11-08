// Ethan Goldstein - CSCE 242
require("dotenv").config();
require("dns").setServers(["8.8.8.8", "1.1.1.1"]); //my wifi's DNS can't look up the Atlas address
const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.static("public"));
app.use(express.json());
app.use(cors());

//indents the json so it is readable in any browser
app.set("json spaces", 2);

//connects to my Atlas database, the connection string is in .env
mongoose
  .connect(process.env.MONGODB_URI)
  .then(() => console.log("Connected to mongodb..."))
  .catch((err) => console.error("could not connect to mongodb...", err));

//the cookies that used to be in my json file, the images are in public/images
let cookies = [
  {
    _id: 1,
    name: "Birthday Cookies",
    category: "Birthdays",
    description: "Bright, colorful cookies with names, ages, and party themes.",
    price: "$36 per dozen",
    min_order: 12,
    main_image: "birthdaycookies.jpg",
  },
  {
    _id: 2,
    name: "School Cookies",
    category: "School Events",
    description: "Cookies for teachers, graduations, and the first day of school.",
    price: "$32 per dozen",
    min_order: 24,
    main_image: "schoolcookies.jpg",
  },
  {
    _id: 3,
    name: "Holiday Cookies",
    category: "Holidays",
    description: "Seasonal designs for Christmas, Halloween, Easter, and more.",
    price: "$34 per dozen",
    min_order: 12,
    main_image: "holidaycookies.jpg",
  },
  {
    _id: 4,
    name: "Wedding & Engagement",
    category: "Weddings",
    description: "Elegant sets with the couple's names, wedding date, and colors.",
    price: "$42 per dozen",
    min_order: 24,
    main_image: "weddingengagement.jpg",
  },
  {
    _id: 5,
    name: "Baby Cookies",
    category: "Baby Showers",
    description: "Soft colors and sweet designs for gender reveals and baby showers.",
    price: "$38 per dozen",
    min_order: 12,
    main_image: "babycookies.jpg",
  },
  {
    _id: 6,
    name: "Custom Sets",
    category: "Any Occasion",
    description: "Tell us your idea and we will design a set made just for you.",
    price: "$40 per dozen",
    min_order: 12,
    main_image: "customsets.jpg",
  },
  {
    _id: 7,
    name: "Branded Cookies",
    category: "Business",
    description: "Cookies with your logo for openings, clients, and company events.",
    price: "$45 per dozen",
    min_order: 36,
    main_image: "brandedcookies.jpg",
  },
  {
    _id: 8,
    name: "Party Favor Cookies",
    category: "Party Favors",
    description: "Individually wrapped cookies that guests can take home.",
    price: "$3.50 each",
    min_order: 24,
    main_image: "partyfavorcookies.jpg",
  },
  {
    _id: 9,
    name: "Cookie Kits",
    category: "Decorate at Home",
    description: "Plain cookies, icing, and sprinkles so you can decorate your own.",
    price: "$28 per kit",
    min_order: 1,
    main_image: "cookiekits.jpg",
  },
];

app.get("/api/cookies", (req, res) => {
  res.json(cookies);
});

app.listen(PORT, () => {
  console.log(`Server listening on port ${PORT}`);
});
