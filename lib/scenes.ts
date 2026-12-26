import { type SceneId, worldIds } from "@/components/flight/route";

/** Everything a chapter, a project or a page can show. */
export const sceneIds = [...worldIds, "sky"] as const;

export const isSceneId = (value: unknown): value is SceneId =>
  (sceneIds as readonly unknown[]).includes(value);

/** Worlds for projects that have none chosen in the CMS. Others get the sky. */
const projectScenes: Record<string, SceneId> = {
  "sunshine-rpa-commercial-rules-automation": "sousse",
  "just-sunshine-uk-travel-agency-relaunch": "london",
  "el-mouradi-media-center": "return",
  "tunisia-excursion-booking-platform": "desert",
  "chic-chac-digital-transformation": "france",
  "vermeg-ai-ready-e-learning-platform": "campus",
  "personal-portfolio-platform": "takeoff",
  "university-chatbot-student-services": "tunis",
  "library-management-full-stack-application": "library",
};

export const sceneForProject = ({
  slug,
  scene,
}: {
  slug: string;
  scene?: SceneId;
}): SceneId => scene ?? projectScenes[slug] ?? "sky";

const pageScenes: Record<string, SceneId> = {
  about: "hotel",
  experience: "hotel",
  expertise: "sousse",
  education: "tunis",
  certifications: "campus",
  contact: "world",
};

export const sceneForPage = ({
  pageKey,
  scene,
}: {
  pageKey: string;
  scene?: SceneId;
}): SceneId => scene ?? pageScenes[pageKey] ?? "sky";

/** Short names, for choosing a world in the CMS. */
export const sceneNames: Record<SceneId, string> = {
  tunis: "Carthage and the university",
  hotel: "Hotel by the sea",
  france: "Street in France",
  sousse: "Sousse and the robot",
  return: "Hotel at night with photos",
  london: "London",
  desert: "El Jem and the desert",
  campus: "Laptop and students",
  library: "Library",
  sky: "Open sky",
  takeoff: "Your name in the clouds",
  world: "The Earth",
};

/** What the pictures show, for people who cannot see them. */
export const sceneDescriptions: Record<SceneId, string> = {
  sky: "A small plane above a sea of clouds at sunset",
  takeoff:
    "The name Ahmed Aziz Mhiri in giant letters built like a seaside hotel, above the clouds at sunset",
  tunis:
    "A tiny planet with the columns of Carthage standing like a rising chart, a white village, a university and a stack of books",
  hotel: "A tiny planet with a seaside hotel, its pool, palms and parasols",
  france:
    "A tiny planet with a French street, a barbershop and a phone that shows its bookings",
  sousse:
    "A tiny planet with the fortress of Sousse and a robot that checks invoices on a belt",
  return:
    "A tiny planet with a hotel at night, and a wall of its photos in the sky",
  london:
    "A tiny planet with Big Ben, a red bus, a big wheel and a travel agency with a sun on its roof",
  world: "The Earth at sunrise, with landmarks and flight routes from Tunisia",
  desert:
    "A tiny planet with the amphitheatre of El Jem, dunes, an oasis and an excursion car",
  campus:
    "A tiny planet with a large laptop that teaches a class, books and a graduation cap",
  library: "A tiny planet made of shelves and giant books",
};
