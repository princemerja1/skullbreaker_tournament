import http from "k6/http";
import { sleep } from "k6";

export const options = {
  stages: [
    { duration: "2m", target: 100 }, // Ramp-up to 100 VUs over 2 minutes
    { duration: "3m", target: 100 }, // Sustained load at 100 VUs for 3 minutes
    { duration: "2m", target: 300 }, // Spike to 300 VUs over 2 minutes
    { duration: "2m", target: 300 }, // Hold peak load of 300 VUs for 2 minutes
    { duration: "1m", target: 0 },   // Cool down to 0 VUs over 1 minute
  ],
};

export default function () {
  http.get("https://skullbreaker.in");
  sleep(1);
}