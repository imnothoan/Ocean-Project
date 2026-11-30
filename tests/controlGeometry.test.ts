import {describe,expect,it} from 'vitest';
import {controlGeometry,textSlots,type ControlLayer} from '../src/features/design/controlGeometry';

describe('native controls in ungrouped Figma frames',()=>{
  const plate:ControlLayer={node:'plate',role:'shape',box:[20,80,350,46]};
  const field:ControlLayer={node:'text',role:'copy',box:[34,94,90,19]};
  it('fits a longer live label inside its card without covering an adjacent icon',()=>{
    const icon:ControlLayer={node:'arrow',role:'shape',box:[286,92,20,22]};
    expect(textSlots([plate,field,icon],393,{text:'A full venue name'}).text).toEqual([34,94,250,19]);
    const center={...field,align:'center',box:[160,94,45,19] as [number,number,number,number]};
    const box=textSlots([plate,center],393,{text:'New title'}).text;
    expect(box[0]+box[2]/2).toBe(182.5);
  });
  it('uses the full input plate and never captures an adjacent field',()=>{
    expect(controlGeometry([plate,field],{},new Set(['text'])).inputs.text).toEqual(plate.box);
    const second:ControlLayer={...field,node:'second',box:[176,94,70,19]};
    expect(controlGeometry([plate,field,second],{},new Set(['text','second'])).inputs).toEqual({});
  });
  it('expands a single label action without swallowing two separate choices',()=>{
    const act=()=>{};
    expect(controlGeometry([plate,field],{text:act},new Set()).backgrounds[0].content.node).toBe('text');
    const link:ControlLayer={node:'link',role:'link',box:[176,94,70,19],target:'next'};
    expect(controlGeometry([plate,field,link],{text:act},new Set()).backgrounds).toEqual([]);
  });
  it('leaves one focusable action when the Figma label and the plate select the same choice', () => {
    const select = () => {};
    expect(controlGeometry([plate, field], { plate: select, text: select }, new Set()).sharedActions)
      .toEqual([{ plate: 'plate', copy: field }]);
    expect(controlGeometry([plate, field], { plate: select, text: () => {} }, new Set()).sharedActions)
      .toEqual([]);
  });
});
