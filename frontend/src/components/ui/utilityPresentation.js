// Shared display vocabulary. Existing persisted/preview method values are unchanged.
export const utilityMethodLabels={meter:'Theo đồng hồ',split:'Chia hoá đơn tổng',perPerson:'Cố định theo người'};
export const utilityUnits={electric:'₫/kWh',waterMeter:'₫/m³',waterFixed:'₫/người/tháng'};
export const electricMethodLabel=split=>split?utilityMethodLabels.split:utilityMethodLabels.meter;
export const waterMethodLabel=meter=>meter?utilityMethodLabels.meter:utilityMethodLabels.perPerson;
export const roomWaterLabel=value=>value==='Nước đồng hồ'||value===utilityMethodLabels.meter?utilityMethodLabels.meter:value==='Nước cố định'||value===utilityMethodLabels.perPerson?utilityMethodLabels.perPerson:value||'Chưa thiết lập';
export const utilityRateText=(value,unit)=>value==null||value===''?'Chưa thiết lập':new Intl.NumberFormat('vi-VN',{maximumFractionDigits:2}).format(value)+' '+unit;
