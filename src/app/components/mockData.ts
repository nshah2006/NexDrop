export interface Building {
  id: string;
  name: string;
  address: string;
  city: "Dallas" | "Austin" | "Fort Worth";
  industry: "Public Facility" | "Technology" | "Commercial" | "Manufacturing" | "All";
  lat: number;
  lng: number;
  roofArea: number; // sq ft
  hasCoolingTower: boolean;
  viabilityScore: number; // 0-100
  confidenceScore: number; // 0-100
  rainfall: number; // inches per year
  waterRate: number; // $ per 1000 gallons
  sewerRate: number; // $ per 1000 gallons
  esgGoals: string;
}

export const mockBuildings: Building[] = [
  {
    id: "1",
    name: "Dallas Convention Center",
    address: "650 S Griffin St, Dallas, TX 75202",
    city: "Austin",
    industry: "Public Facility",
    lat: 30.180782,
    lng: -97.691802,
    roofArea: 185000,
    hasCoolingTower: true,
    viabilityScore: 94,
    confidenceScore: 92,
    rainfall: 34,
    waterRate: 4.85,
    sewerRate: 6.12,
    esgGoals: "Target net-zero water by 2030, LEED Platinum certification in progress"
  },
  {
    id: "2",
    name: "Texas Instruments Building",
    address: "12500 TI Blvd, Dallas, TX 75243",
    city: "Dallas",
    industry: "Manufacturing",
    lat: 32.913674,
    lng: -96.663003,
    roofArea: 220000,
    hasCoolingTower: true,
    viabilityScore: 91,
    confidenceScore: 89,
    rainfall: 34,
    waterRate: 4.85,
    sewerRate: 6.12,
    esgGoals: "Committed to 50% water reduction by 2028, corporate sustainability initiative"
  },
  {
    id: "3",
    name: "AT&T Discovery District",
    address: "308 S Akard St, Dallas, TX 75202",
    city: "Austin",
    industry: "Commercial",
    lat: 30.182123,
    lng: -97.691276,
    roofArea: 156000,
    hasCoolingTower: true,
    viabilityScore: 88,
    confidenceScore: 95,
    rainfall: 34,
    waterRate: 4.85,
    sewerRate: 6.12,
    esgGoals: "ESG reporting framework includes water stewardship metrics"
  },
  {
    id: "4",
    name: "Austin Convention Center",
    address: "500 E Cesar Chavez St, Austin, TX 78701",
    city: "Austin",
    industry: "Public Facility",
    lat: 30.183582,
    lng: -97.692999,
    roofArea: 247000,
    hasCoolingTower: true,
    viabilityScore: 96,
    confidenceScore: 94,
    rainfall: 35,
    waterRate: 5.12,
    sewerRate: 6.45,
    esgGoals: "Zero waste facility by 2027, active water conservation program"
  },
  {
    id: "5",
    name: "Dell Technologies Campus",
    address: "One Dell Way, Round Rock, TX 78682",
    city: "Dallas",
    industry: "Technology",
    lat: 32.910108,
    lng: -96.664095,
    roofArea: 340000,
    hasCoolingTower: true,
    viabilityScore: 93,
    confidenceScore: 91,
    rainfall: 35,
    waterRate: 5.12,
    sewerRate: 6.45,
    esgGoals: "2030 moonshot goals include water positivity across all facilities"
  },
  {
    id: "6",
    name: "Apple Campus Austin",
    address: "12545 Riata Vista Cir, Austin, TX 78727",
    city: "Austin",
    industry: "Technology",
    lat: 30.184223,
    lng: -97.69408,
    roofArea: 192000,
    hasCoolingTower: true,
    viabilityScore: 89,
    confidenceScore: 88,
    rainfall: 35,
    waterRate: 5.12,
    sewerRate: 6.45,
    esgGoals: "100% carbon neutral by 2030, water stewardship core to environmental strategy"
  },
  {
    id: "7",
    name: "Bank of America Plaza",
    address: "901 Main St, Dallas, TX 75202",
    city: "Dallas",
    industry: "Commercial",
    lat: 32.697499,
    lng: -97.058221,
    roofArea: 124000,
    hasCoolingTower: false,
    viabilityScore: 82,
    confidenceScore: 87,
    rainfall: 34,
    waterRate: 4.85,
    sewerRate: 6.12,
    esgGoals: "Energy Star certified, exploring additional sustainability measures"
  },
  {
    id: "8",
    name: "Samsung Semiconductor",
    address: "12100 Samsung Blvd, Austin, TX 78754",
    city: "Fort Worth",
    industry: "Manufacturing",
    lat: 32.929237,
    lng: -97.104853,
    roofArea: 285000,
    hasCoolingTower: true,
    viabilityScore: 90,
    confidenceScore: 93,
    rainfall: 35,
    waterRate: 5.12,
    sewerRate: 6.45,
    esgGoals: "Water reuse target of 75% by 2025, aggressive environmental commitments"
  }
];
