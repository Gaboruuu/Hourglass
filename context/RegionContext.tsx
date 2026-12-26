import React, { createContext, useContext, useEffect, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { logger } from "@/utils/logger";
import { eventTime, REGION_CONFIGS, RegionConfig, RegionType } from "@/utils/serverTime";

const REGION_STORAGE_KEY = "app-region";

interface RegionContextType {
  region: RegionType;
  setRegion: (region: RegionType) => void;
  /** The 04:00 reset of a "YYYY-MM-DD" date in the selected region */
  getResetTimeForDate: (date: string) => Date;
  getUtcOffset: () => number;
  getRegionHour: () => number;
  regionConfig: RegionConfig;
  availableRegions: RegionType[];
}

const RegionContext = createContext<RegionContextType | undefined>(undefined);

interface RegionProviderProps {
  children: React.ReactNode;
}

export const RegionProvider: React.FC<RegionProviderProps> = ({ children }) => {
  // null until the saved region is read
  const [region, setRegionState] = useState<RegionType | null>(null);

  useEffect(() => {
    const loadRegion = async () => {
      let saved: string | null = null;
      try {
        saved = await AsyncStorage.getItem(REGION_STORAGE_KEY);
      } catch (error) {
        logger.error("RegionContext", "Failed to load the saved region", error);
      }
      setRegionState(saved && Object.keys(REGION_CONFIGS).includes(saved) ? (saved as RegionType) : "europe");
    };
    loadRegion();
  }, []);

  // The splash screen is still up. Waiting here means nothing is ever calculated for the wrong region
  if (!region) return null;

  const setRegion = (newRegion: RegionType) => {
    setRegionState(newRegion);
    AsyncStorage.setItem(REGION_STORAGE_KEY, newRegion).catch((error) =>
      logger.error("RegionContext", "Failed to save the region", error),
    );
  };

  const getResetTimeForDate = (date: string): Date => new Date(eventTime(date, region));

  const getUtcOffset = (): number => {
    return REGION_CONFIGS[region].utcOffset;
  };

  const getRegionHour = (): number => {
    return REGION_CONFIGS[region].resetHour;
  };

  return (
    <RegionContext.Provider
      value={{
        region,
        setRegion,
        getResetTimeForDate,
        getUtcOffset,
        getRegionHour,
        regionConfig: REGION_CONFIGS[region],
        availableRegions: Object.keys(REGION_CONFIGS) as RegionType[],
      }}
    >
      {children}
    </RegionContext.Provider>
  );
};

export const useRegionContext = (): RegionContextType => {
  const context = useContext(RegionContext);
  if (context === undefined) {
    throw new Error("useRegionContext must be used within a RegionProvider");
  }
  return context;
};

export default RegionContext;
