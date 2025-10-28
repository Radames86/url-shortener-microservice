import express from "express";
import cors from "cors";
import morgan from "morgan";
import dns from "dns";
import { URL } from "url";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;


app.use(cors());                   
app.use(morgan("dev"));             
app.use(express.urlencoded({ extended: true })); 
app.use(express.json());            


app.use(express.static(path.join(__dirname, "public")));


let nextId = 1;
const idToUrl = new Map();


function isValidHttpUrl(str) {
  try {
    const u = new URL(str);
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
}


function validateHostname(urlString) {
  const { hostname } = new URL(urlString);
  return new Promise((resolve, reject) => {
    dns.lookup(hostname, (err) => {
      if (err) return reject(err); 
      resolve();
    });
  });
}


app.post("/api/shorturl", async (req, res) => {
  const { url } = req.body;
  console.log("METHOD:", req.method, "BODY:", req.body)
  
  if(!url){
    return res.json({ error: "invalid url" })
  }
  
  if (!isValidHttpUrl(url)) {
    return res.json({ error: "invalid url" });
  }

  try {
    await validateHostname(url);
  } catch {
    return res.json({ error: "invalid url" });
  }

  
  for (const [id, savedUrl] of idToUrl.entries()) {
    if (savedUrl === url) {
      return res.json({ original_url: url, short_url: id });
    }
  }

  
  const id = nextId++;
  idToUrl.set(id, url);
  res.json({ original_url: url, short_url: id });
});


app.get("/api/shorturl/:id", (req, res) => {
  const id = Number(req.params.id);
  if (!idToUrl.has(id)) {
    return res.status(404).json({ error: "No short URL found for given input" });
  }
  const original = idToUrl.get(id);
  res.redirect(original);
});


app.get("/api/shorturl", (req, res) => {
  res.json({ message: "POST a 'url' to this endpoint to receive { original_url, short_url }" });
});


app.listen(PORT, () => {
  console.log(`URL Shortener listening at http://localhost:${PORT}`);
});