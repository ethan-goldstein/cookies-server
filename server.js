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

//what one cookie set looks like in the database, every set needs a picture
const cookieSchema = new mongoose.Schema({
  name: { type: String, required: true },
  category: { type: String, required: true },
  description: { type: String, required: true },
  price: { type: String, required: true },
  min_order: { type: Number, required: true },
  main_image: { type: String, required: true },
});

//this makes a Cookie class, mongo saves them in a "cookies" collection
const Cookie = mongoose.model("Cookie", cookieSchema);

//the cookies that used to be in my array, the images are in public/images
//these only get added the first time, when the database is still empty
const starterCookies = [
  {
    name: "Birthday Cookies",
    category: "Birthdays",
    description: "Bright, colorful cookies with names, ages, and party themes.",
    price: "$36 per dozen",
    min_order: 12,
    main_image: "birthdaycookies.jpg",
  },
  {
    name: "School Cookies",
    category: "School Events",
    description: "Cookies for teachers, graduations, and the first day of school.",
    price: "$32 per dozen",
    min_order: 24,
    main_image: "schoolcookies.jpg",
  },
  {
    name: "Holiday Cookies",
    category: "Holidays",
    description: "Seasonal designs for Christmas, Halloween, Easter, and more.",
    price: "$34 per dozen",
    min_order: 12,
    main_image: "holidaycookies.jpg",
  },
  {
    name: "Wedding & Engagement",
    category: "Weddings",
    description: "Elegant sets with the couple's names, wedding date, and colors.",
    price: "$42 per dozen",
    min_order: 24,
    main_image: "weddingengagement.jpg",
  },
  {
    name: "Baby Cookies",
    category: "Baby Showers",
    description: "Soft colors and sweet designs for gender reveals and baby showers.",
    price: "$38 per dozen",
    min_order: 12,
    main_image: "babycookies.jpg",
  },
  {
    name: "Custom Sets",
    category: "Any Occasion",
    description: "Tell us your idea and we will design a set made just for you.",
    price: "$40 per dozen",
    min_order: 12,
    main_image: "customsets.jpg",
  },
  {
    name: "Branded Cookies",
    category: "Business",
    description: "Cookies with your logo for openings, clients, and company events.",
    price: "$45 per dozen",
    min_order: 36,
    main_image: "brandedcookies.jpg",
  },
  {
    name: "Party Favor Cookies",
    category: "Party Favors",
    description: "Individually wrapped cookies that guests can take home.",
    price: "$3.50 each",
    min_order: 24,
    main_image: "partyfavorcookies.jpg",
  },
  {
    name: "Cookie Kits",
    category: "Decorate at Home",
    description: "Plain cookies, icing, and sprinkles so you can decorate your own.",
    price: "$28 per kit",
    min_order: 1,
    main_image: "cookiekits.jpg",
  },
];

//connects to my Atlas database (the connection string is in .env),
//then fills it with my starter cookies if nothing is in it yet
mongoose
  .connect(process.env.MONGODB_URI)
  .then(async () => {
    console.log("Connected to mongodb...");
    if ((await Cookie.countDocuments()) === 0) {
      await Cookie.insertMany(starterCookies);
      console.log("Added the starter cookies to the database");
    }
  })
  .catch((err) => console.error("could not connect to mongodb...", err));

//mongo ids are 24 letters and numbers, anything else can't be a cookie set
const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

//sends every cookie set in the database
app.get("/api/cookies", async (req, res, next) => {
  try {
    const cookies = await Cookie.find();
    res.send(cookies);
  } catch (err) {
    next(err);
  }
});

//sends one cookie set
app.get("/api/cookies/:id", async (req, res, next) => {
  try {
    const cookie = isValidId(req.params.id) ? await Cookie.findById(req.params.id) : null;

    if (!cookie) {
      res.status(404).send("That cookie set isn't in the gallery anymore.");
      return;
    }

    res.send(cookie);
  } catch (err) {
    next(err);
  }
});

//adds a new cookie set from the form on my gallery page
app.post("/api/cookies", upload.single("image"), async (req, res, next) => {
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
  const cookie = new Cookie({
    name: result.value.name,
    category: result.value.category,
    description: result.value.description,
    price: result.value.price,
    min_order: result.value.min_order,
    main_image: req.file.filename,
  });

  try {
    const newCookie = await cookie.save();
    res.status(200).send(newCookie);
  } catch (err) {
    next(err);
  }
});

//edits a cookie set, the picture is optional here since it already has one
app.put("/api/cookies/:id", upload.single("image"), async (req, res, next) => {
  const result = validateCookie(req.body);

  if (result.error) {
    res.status(400).send(result.error.details[0].message);
    return;
  }

  const fieldsToUpdate = {
    name: result.value.name,
    category: result.value.category,
    description: result.value.description,
    price: result.value.price,
    min_order: result.value.min_order,
  };

  //only swap the picture if they picked a new one
  if (req.file) {
    fieldsToUpdate.main_image = req.file.filename;
  }

  try {
    //returnDocument "after" sends back the cookie set after the change, not before
    const cookie = isValidId(req.params.id)
      ? await Cookie.findByIdAndUpdate(req.params.id, fieldsToUpdate, { returnDocument: "after" })
      : null;

    if (!cookie) {
      res.status(404).send("That cookie set isn't in the gallery anymore.");
      return;
    }

    res.status(200).send(cookie);
  } catch (err) {
    next(err);
  }
});

//removes a cookie set from the gallery
app.delete("/api/cookies/:id", async (req, res, next) => {
  try {
    const cookie = isValidId(req.params.id) ? await Cookie.findByIdAndDelete(req.params.id) : null;

    if (!cookie) {
      res.status(404).send("That cookie set isn't in the gallery anymore.");
      return;
    }

    res.status(200).send(cookie);
  } catch (err) {
    next(err);
  }
});

//the same rules my form checks before it sends anything
//_id is allowed in case the edit form ever sends it along
const validateCookie = (cookie) => {
  const schema = Joi.object({
    _id: Joi.allow(""),
    name: Joi.string().trim().min(3).max(40).required().label("Cookie set name"),
    category: Joi.string().trim().min(3).max(30).required().label("Category"),
    description: Joi.string().trim().min(10).max(200).required().label("Description"),
    price: Joi.string().trim().min(2).max(20).required().label("Price"),
    min_order: Joi.number().integer().min(1).max(500).required().label("Minimum order"),
  });

  return schema.validate(cookie);
};

//if a picture is over 5MB multer throws an error, this sends it back as a normal message
//this also catches database errors so the server answers instead of hanging
app.use((err, req, res, next) => {
  if (err.code === "LIMIT_FILE_SIZE") {
    res.status(400).send("The picture has to be 5MB or smaller.");
    return;
  }
  console.error(err);
  res.status(500).send("Something went wrong on the server. Please try again.");
});

app.listen(PORT, () => {
  console.log(`Server listening on port ${PORT}`);
});