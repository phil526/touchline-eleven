import test from 'node:test';
import assert from 'node:assert/strict';
import {createFootballer} from '../client/animation.js';
import {createPlayerGeometries} from '../client/player-model.js';
import * as THREE from 'three';

test('both model detail levels provide finite, bounded surfaces for every articulated part',()=>{
  const counts=[];
  for(const detail of ['near','far']){
    const shapes=createPlayerGeometries(detail);
    for(const [name,geometry] of Object.entries(shapes)){
      const {position,normal,color,uv}=geometry.attributes;
      for(const attribute of [position,normal,color,uv])assert.ok(attribute.array.every(Number.isFinite),`${name} has finite surface data`);
      assert.equal(normal.count,position.count);assert.equal(color.count,position.count);assert.equal(uv.count,position.count);
      assert.ok(geometry.index.array.every(index=>index<position.count));
      geometry.computeBoundingBox();
      if(/head|crop|sweep|curls/.test(name)){
        const box=geometry.boundingBox;
        assert.ok(box.max.y<.2&&box.min.y>-.15&&box.max.x<.14&&box.min.x>-.14,`${name} stays on the head without spikes`);
      }
    }
    const shorts=shapes.shorts.attributes;
    assert.equal(shorts.legWeight.count,shorts.position.count);
    assert.ok(shorts.legWeight.array.every(w=>w>=0&&w<=1));
    for(let i=0;i<shorts.position.count;i++)if(shorts.position.getY(i)>.004)assert.equal(shorts.legWeight.getX(i),0,'Waist stays attached to the body');
    let triangles=0;
    for(let i=0;i<22;i++)for(const p of createFootballer(i,i<11?0:1,i%11===0).parts){
      assert.ok(shapes[p.shape],`Renderer provides ${p.shape}`);
      if(detail==='near'||!p.detail)triangles+=shapes[p.shape].index.count/3;
    }
    counts.push(triangles);Object.values(shapes).forEach(g=>g.dispose());
  }
  assert.ok(counts[1]<counts[0]*.55,'Distance detail substantially reduces geometry');
  assert.ok(counts[1]<60000,'All 22 distant models fit the mobile mesh budget');
});

test('continuous arm weights keep the shoulder fixed and wrist attached through elbow bends',()=>{
  for(const detail of ['near','far']){
    const g=createPlayerGeometries(detail),p=g.arm.attributes.position,w=g.arm.attributes.elbowWeight;
    assert.equal(w.count,p.count);assert.ok(w.array.every(n=>n>=0&&n<=1));
    for(const angle of [0,-.85,-1.6,-2.3]){
      const q=new THREE.Quaternion().setFromEuler(new THREE.Euler(angle,.1,0)),pivot=new THREE.Vector3(0,-.285,0);
      for(let i=0;i<p.count;i++){
        const v=new THREE.Vector3().fromBufferAttribute(p,i),before=v.clone();
        const blended=new THREE.Quaternion(0,0,0,1).slerp(q,w.getX(i));v.sub(pivot).applyQuaternion(blended).add(pivot);
        assert.ok(v.toArray().every(Number.isFinite));
        if(before.y>-.23)assert.ok(v.distanceTo(before)<1e-7,'Upper arm stays attached to shoulder');
        if(before.y<-.48)assert.ok(v.distanceTo(before.clone().sub(pivot).applyQuaternion(q).add(pivot))<1e-7,'Wrist follows the hand bone');
      }
    }
    Object.values(g).forEach(shape=>shape.dispose());
  }
});

test('left and right hand/boot meshes preserve winding without negative instance scales',()=>{
  const g=createPlayerGeometries();
  for(let index=0;index<22;index++)for(const part of createFootballer(index,index<11?0:1,index%11===0).parts){
    assert.ok(part.node.scale.x>0&&part.node.scale.y>0&&part.node.scale.z>0,'Instanced meshes require positive scales');
  }
  for(const [a,b] of [['hand','handLeft'],['bootPanel','bootPanelLeft']]){
    const original=g[a],mirrored=g[b];assert.equal(original.index.count,mirrored.index.count);
    for(let i=0;i<original.attributes.position.count;i++)assert.ok(mirrored.attributes.position.getX(i)===-original.attributes.position.getX(i));
    for(let i=0;i<original.index.count;i+=3){assert.equal(mirrored.index.array[i],original.index.array[i+1]);assert.equal(mirrored.index.array[i+1],original.index.array[i]);}
  }
  Object.values(g).forEach(shape=>shape.dispose());
});
