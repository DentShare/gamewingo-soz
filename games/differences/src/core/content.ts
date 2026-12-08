export interface Detail { id:string; x:number; y:number; w:number; h:number }
export interface Story { id:string; details:Detail[] }
/** Rectangles are normalized to the complete illustration, shared by crop and hit testing. */
export const STORIES:Story[]=[
  {id:'fox',details:[
    {id:'umbrella',x:.01,y:.08,w:.65,h:.23},
    {id:'tree-pear',x:.72,y:.15,w:.18,h:.15},
    {id:'table-pear',x:.63,y:.53,w:.14,h:.12},
    {id:'basket',x:.11,y:.64,w:.34,h:.25},
  ]},
  {id:'rabbit',details:[
    {id:'butterfly',x:.142,y:.045,w:.105,h:.16},
    {id:'sun',x:.665,y:0,w:.205,h:.20},
    {id:'can',x:.008,y:.58,w:.25,h:.30},
    {id:'flower',x:.79,y:.56,w:.16,h:.23},
    {id:'carrots',x:.59,y:.425,w:.18,h:.11},
  ]},
  {id:'bear',details:[
    {id:'kite',x:.055,y:.01,w:.22,h:.205},
    {id:'gull',x:.64,y:0,w:.16,h:.16},
    {id:'bucket',x:.04,y:.61,w:.14,h:.20},
    {id:'starfish',x:.84,y:.78,w:.14,h:.15},
    {id:'fruit',x:.73,y:.46,w:.09,h:.13},
  ]},
];
