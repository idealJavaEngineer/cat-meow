import { useEffect, useState, useRef } from "react";
import "./App.css";

const meows = [
  "/sounds/meow1.mp3",
  "/sounds/meow2.mp3",
  "/sounds/meow3.mp3",
];

function CatCard({ cat }) {
  const audioRef = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [hover, setHover] = useState(false);

  const togglePlay = (cat) => {
    const audio = audioRef.current;

    // compute sound path from cat.name in case audio src needs to be (re)assigned
    const sanitizedName = (cat?.name || "").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
    const soundPath = `/static/sounds/${sanitizedName}.mp3`;
    console.log(soundPath)
    if (audio) {
      // set src if it's different
      if (audio.src && !audio.src.endsWith(soundPath)) {
        audio.src = soundPath;
      } else if (!audio.src) {
        audio.src = soundPath;
      }

      if (playing) audio.pause();
      else audio.play();
    }
  };

  return (
    <div
      id="cat-content-container"
      className="bg-white shadow-lg rounded-2xl p-4 flex flex-col items-center text-center"
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        marginBottom: "5%",
        background: "#FFD9D9",
        padding: "0.7%",
        width: "500px",
        borderRadius: "8px",
        boxShadow: hover
          ? "0 10px 25px rgba(0,0,0,0.35)"
          : "0 4px 12px rgba(0,0,0,0.15)",
        transform: hover ? "translateY(-6px)" : "translateY(0)",
        transition: "box-shadow 180ms ease, transform 900ms ease"
      }}
    >
      <img
        src={cat.imageUrl}
        alt={cat.name}
        className="object-cover h-40 w-full"
        style={{ borderRadius: "6px", width: "500px", height: "auto" }}
      />

      {/* name, origin and button on one line */}
      <div className="w-full mt-3 flex items-center justify-between gap-3"
        style={{ display: "flex", justifyContent: "space-around" }}
      >
        <h2 className="text-lg font-semibold">{cat.name}</h2>
        {/* <h2 className="text-sm text-gray-500 italic">{cat.origin || "Unknown origin"}</h2> */}
        <button
          onClick={() => togglePlay(cat)}
          className="bg-blue-500 text-white px-4 py-2 rounded-xl hover:bg-blue-600"
          style={{ backgroundColor: "#FF8C94" }}
        >
          {playing ? "Pause" : "Play Meow"}
        </button>
      </div>

      <audio
        ref={audioRef}
        src={cat.sound}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => setPlaying(false)}
      />
    </div>
  );
}

export default function App() {
  const [cats, setCats] = useState([]);
  const [loading, setLoading] = useState(true);

  const CAT_API_KEY = import.meta.env.VITE_CAT_API_KEY;
  // hoist fetch so it can be called by both the effect and the Refresh button
  const fetchCatsByBreed = async () => {
    setLoading(true);
    try {
      // Check localStorage cache first
      const cached = localStorage.getItem("cats_by_breed_v1");
      if (cached) {
        const parsed = JSON.parse(cached);
        setCats(parsed);
        setLoading(false);
        return;
      }

      // Step 1: Get all breeds
      const breedRes = await fetch("https://api.thecatapi.com/v1/breeds", {
        headers: { "x-api-key": CAT_API_KEY },
      });
      const breeds = await breedRes.json();

      // Step 2: Limit to 9–12 breeds for performance
      const selectedBreeds = breeds.slice(0, 10);
      localStorage.setItem("cats_breed", JSON.stringify(selectedBreeds));
      console.log(selectedBreeds);

      // Step 3: For each breed, get one cat image
      const breedPromises = selectedBreeds.map(async (breed) => {
        const imgRes = await fetch(
          `https://api.thecatapi.com/v1/images/search?breed_ids=${breed.id}&limit=1`,
          { headers: { "x-api-key": CAT_API_KEY } }
        );
        const imgData = await imgRes.json();
        const imageUrl = imgData[0]?.url || "";
        return {
          id: breed.id,
          name: breed.name,
          origin: breed.origin,
          imageUrl,
        };
      });

      const catsData = await Promise.all(breedPromises);
      setCats(catsData);

      // Cache the result so refreshing the page won't re-fetch
      try {
        localStorage.setItem("cats_by_breed_v1", JSON.stringify(catsData));
      } catch (e) {
        // storage could fail in private mode or quota exceeded
        console.warn("Failed to cache cats to localStorage:", e);
      }
    } catch (error) {
      console.error("Error fetching cats by breed:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCatsByBreed();
  }, []);

  const handleRefresh = () => {
    // remove cache entries used by this app and refetch
    try {
      localStorage.removeItem("cats_by_breed_v1");
      localStorage.removeItem("cats_breed");
    } catch (e) {
      console.warn("Failed to clear cache:", e);
    }
    fetchCatsByBreed();
  };

  if (loading)
    return (
      <p className="text-center mt-10 text-lg font-medium">
        🐾 Fetching cats by breed...
      </p>
    );

  return (
    <div className="min-h-screen bg-gradient-to-br from-yellow-100 to-orange-200 p-10"
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        height: "100vh",
      }}>
      <div
        id="header"
        style={{
          background: "rgb(255, 217, 217)",
          width: "100%",
          textAlign: "center",
          marginBottom: "0.5%",
          borderBottom: "rgb(255, 140, 148) solid 2px",
          display: "flex",
          flexDirection: "row",
          justifyContent: "space-around",
          height: "25vh",
        }}>
        <h1 className="text-3xl font-bold text-center"
          style={{ margin: "2%" }}
        >
          🐱 Meows Gallery..
        </h1>
        <div style={{ alignItems: "center", display: "flex", height: "100%" }}>
        <button
          onClick={handleRefresh}
          className="bg-blue-500 text-white px-4 py-2 rounded-xl hover:bg-blue-600"
          style={{ backgroundColor: "#FF8C94", border: "2px solid rgb(171 107 111)" }}
        >
          <span>Refresh cats</span>
        </button>
        </div>
      </div>
      <h2 className="text-center text-gray-600 mb-8"
        style={{ margin: "0% 0% 0.5% 0%" }}>
        Each cat represents a unique characteristic, just as unique you are.
      </h2>
      <div className="grid gap-6 grid-cols-1 sm:grid-cols-2 md:grid-cols-3"
        style={{
          width: "100%",
          display: "flex",
          flexDirection: "column",
          maxHeight: "75vh",
          overflowY: "scroll",
          scrollbarWidth: "none",
          alignItems: "center"
        }}>
        {cats.map((cat) => (
          <CatCard key={cat.id} cat={cat} />
        ))}
      </div>
    </div>
  );
}
