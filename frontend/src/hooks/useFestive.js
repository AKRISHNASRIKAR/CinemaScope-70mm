import { useSyncExternalStore } from "react";
import { getSnow, isFestive, subscribeSnow } from "@/lib/utils/festive";

/* True during the holiday season (or a ?festive=on preview). */
export const useFestive = () => isFestive();

/* Whether the visitor wants falling snow. Only matters while useFestive() is true. */
export const useSnowSetting = () => useSyncExternalStore(subscribeSnow, getSnow, getSnow);
