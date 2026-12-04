import {describe,expect,it} from 'vitest';
import { phoneTabs, tabMotion } from '../src/features/design/tabMotion';
import {controlGeometry,phoneTextMetrics,textSlots,type ControlLayer} from '../src/features/design/controlGeometry';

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

it('keeps captions legible on narrow phones and honors larger text settings', () => {
  expect(phoneTextMetrics(10, 12, 320 / 393, 1, false).size).toBe(14);
  expect(phoneTextMetrics(13, 15, 1, 1, true).size).toBe(16);
  expect(phoneTextMetrics(12, 15, 1, 1.4, false).line).toBeGreaterThan(22);
  const caption: ControlLayer = { node: 'caption', role: 'copy', box: [20, 82, 45, 13], font: 10 };
  const next: ControlLayer = { node: 'next', role: 'copy', box: [20, 123, 250, 19] };
  const icon: ControlLayer = { node: 'icon', role: 'shape', box: [128, 80, 20, 19] };
  const slot = textSlots([caption, next, icon], 393, {}).caption;
  expect(slot[0] + slot[2]).toBeLessThan(128);
  expect(slot[3]).toBeGreaterThan(28);
  expect(slot[1] + slot[3]).toBeLessThan(123);
});

it('preserves each Figma tab direction, the report dissolve, and the 300 ms timing', () => {
  for (const [i, from] of phoneTabs.entries()) {
    for (const [j, to] of phoneTabs.entries()) {
      if (i === j) expect(tabMotion(from, to)).toBeUndefined();
      else expect(tabMotion(from, to)).toMatchObject({ direction: j > i ? 1 : -1, dissolve: j === 2, duration: 300 });
    }
  }
  expect(tabMotion('403:2759', '258:426')?.easeInOut).toBe(true);
  expect(tabMotion('666:3592', '101:2769')?.easeInOut).toBe(false);
});
