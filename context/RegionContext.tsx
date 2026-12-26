import React from "react";
import { createContext, useContext, useEffect, useState } from "react";

import { eventTime, REGION_CONFIGS, RegionConfig, RegionType } from "@/utils/serverTime";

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
  const [region, setRegion] = useState<RegionType>("europe");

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
