import type { Layer } from './scene';
export type IfcLayer=Layer|'unclassified';
export function classifyIfcType(type:string):IfcLayer{
 const t=type.toUpperCase().replace(/^IFC/,'');
 if(/^(WALL|SLAB|BEAM|COLUMN|FOOTING|PILE|ROOF|STAIR|RAMP|DOOR|WINDOW|CURTAINWALL|MEMBER|PLATE|COVERING|BUILDINGELEMENTPART)/.test(t))return 'structure';
 if(/^(DUCT|AIRTERMINAL|AIRHANDLING|FAN|CHILLER|BOILER|COIL|DAMPER|HEATEXCHANGER|HUMIDIFIER|EVAPORATOR|CONDENSER|UNITARYEQUIPMENT)/.test(t))return 'hvac';
 if(/^(CABLE|ELECTRIC|TRANSFORMER|SWITCHINGDEVICE|PROTECTIVEDEVICE|OUTLET|LIGHTFIXTURE)/.test(t))return 'electrical';
 if(/^(SENSOR|ACTUATOR|CONTROLLER|FLOWINSTRUMENT|ALARM)/.test(t))return 'controls';
 if(/^(SANITARYTERMINAL|WASTETERMINAL)/.test(t))return 'plumbing';
 if(/^(FIRESUPPRESSIONTERMINAL)/.test(t))return 'fire';
 return 'unclassified';
}
export function classifySystem(name:string):IfcLayer|undefined{
 const n=name.toUpperCase();
 if(/^(?:FIREPROTECTION|SPRINKLER|FIRE)/.test(n))return 'fire';
 if(/^(?:VENTILATION|AIRCONDITIONING|EXHAUST|HEATING|COOLING|REFRIGERATION|CHILLEDWATER)/.test(n))return 'hvac';
 if(/^(?:DOMESTICCOLDWATER|DOMESTICHOTWATER|WATERSUPPLY|SANITARY|SEWAGE|DRAINAGE|RAINWATER)/.test(n))return 'plumbing';
 if(/^(?:ELECTRICAL|LIGHTING|POWER)/.test(n))return 'electrical';
 if(/^(?:CONTROL|COMMUNICATION|DATA|SIGNAL|SECURITY)/.test(n))return 'controls';
 return undefined;
}
