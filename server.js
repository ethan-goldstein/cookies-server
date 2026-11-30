// Ethan Goldstein - CSCE 242
require("dotenv").config();
require("dns").setServers(["8.8.8.8", "1.1.1.1"]); //my wifi's DNS can't look up the Atlas address
const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const multer = require("multer");
const Joi = require("joi");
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

//saves uploaded cookie pictures into public/images so they show up like the others
//the time in front of the name keeps two uploads with the same file name from replacing each other
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, "./public/images/");
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + "-" + file.originalname.replace(/\s+/g, "-"));
  },
});

//only lets jpg, png, and webp pictures through, up to 5MB (same rules as my form)
const upload = multer({
  storage: storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    cb(null, ["image/jpeg", "image/png", "image/webp"].includes(file.mimetype));
  },
});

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

//id for the next new cookie, so a deleted cookie's id never gets reused
let nextId = cookies.length + 1;

app.get("/api/cookies", (req, res) => {
  res.json(cookies);
});

//adds a new cookie set from the form on my gallery page
app.post("/api/cookies", upload.single("image"), (req, res) => {
  const result = validateCookie(req.body);

  if (result.error) {
    res.status(400).send(result.error.details[0].message);
    return;
  }

  if (!req.file) {
    res.status(400).send("Please add a picture of the cookies (jpg, png, or webp).");
    return;
  }

  //result.value has the trimmed text and min_order turned into a number
  const cookie = {
    _id: nextId++,
    name: result.value.name,
    category: result.value.category,
    description: result.value.description,
    price: result.value.price,
    min_order: result.value.min_order,
    main_image: req.file.filename,
  };

  cookies.push(cookie);
  res.status(200).send(cookie);
});

//edits a cookie set, the picture is optional here since it already has one
app.put("/api/cookies/:id", upload.single("image"), (req, res) => {
  const cookie = cookies.find((c) => c._id === parseInt(req.params.id));

  if (!cookie) {
    res.status(404).send("That cookie set isn't in the gallery anymore.");
    return;
  }

  const result = validateCookie(req.body);

  if (result.error) {
    res.status(400).send(result.error.details[0].message);
    return;
  }

  cookie.name = result.value.name;
  cookie.category = result.value.category;
  cookie.description = result.value.description;
  cookie.price = result.value.price;
  cookie.min_order = result.value.min_order;

  //only swap the picture if they picked a new one
  if (req.file) {
    cookie.main_image = req.file.filename;
  }

  res.status(200).send(cookie);
});

//removes a cookie set from the gallery
app.delete("/api/cookies/:id", (req, res) => {
  const cookie = cookies.find((c) => c._id === parseInt(req.params.id));

  if (!cookie) {
    res.status(404).send("That cookie set isn't in the gallery anymore.");
    return;
  }

  cookies.splice(cookies.indexOf(cookie), 1);
  res.status(200).send(cookie);
});

//the same rules my form checks before it sends anything
const validateCookie = (cookie) => {
  const schema = Joi.object({
    name: Joi.string().trim().min(3).max(40).required().label("Cookie set name"),
    category: Joi.string().trim().min(3).max(30).required().label("Category"),
    description: Joi.string().trim().min(10).max(200).required().label("Description"),
    price: Joi.string().trim().min(2).max(20).required().label("Price"),
    min_order: Joi.number().integer().min(1).max(500).required().label("Minimum order"),
  });

  return schema.validate(cookie);
};

//if a picture is over 5MB multer throws an error, this sends it back as a normal message
app.use((err, req, res, next) => {
  res.status(400).send(err.code === "LIMIT_FILE_SIZE" ? "The picture has to be 5MB or smaller." : err.message);
});

app.listen(PORT, () => {
  console.log(`Server listening on port ${PORT}`);
});
