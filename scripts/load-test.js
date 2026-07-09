import http from "k6/http";
import { sleep } from "k6";

export const options = {
  vus: 100,
  duration: "1m",
};

export default function () {
  http.get("https://skullbreaker-nkb446bim-princemerja-projects.vercel.app");
  sleep(1);
}