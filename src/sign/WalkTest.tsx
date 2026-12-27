import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {Kid, HeroCtx, KidPose} from './Kid';
import {LEO, STILLWELL} from './cast';
import {INK_FOCAL, INK_RES} from './toon';

// QA: side view of the walk cycle on a ground line (feet must stay on the ground, no sliding up/down)
const Cam: React.FC = () => {
	const {camera} = useThree();
	const c = camera as THREE.PerspectiveCamera;
	c.position.set(4.2, 0.75, 0.3);
	c.lookAt(new THREE.Vector3(0, 0.7, 0.3));
	c.fov = 32;
	c.updateProjectionMatrix();
	INK_FOCAL.value = 1080 / (2 * Math.tan((32 * Math.PI) / 360));
	INK_RES.value.set(1080, 1080);
	return null;
};
export const WalkTest: React.FC = () => {
	const f = useCurrentFrame();
	const ph = (f / 16) * Math.PI * 2;
	const swing = (st: number): Partial<KidPose> => ({armL: [-0.42 * st * Math.sin(ph) + 0.04, 0.07], armR: [0.42 * st * Math.sin(ph) + 0.04, 0.07], elbowL: 0.32 + 0.25 * st * Math.max(0, -Math.sin(ph)), elbowR: 0.32 + 0.25 * st * Math.max(0, Math.sin(ph))});
	return (
		<AbsoluteFill style={{background: '#cfd6de'}}>
			<ThreeCanvas width={1080} height={1080} gl={{antialias: true, preserveDrawingBuffer: true}}>
				<Cam />
				<ambientLight intensity={0.6} />
				<directionalLight position={[3, 5, 4]} intensity={1.4} />
				<mesh position={[0, -0.005, 0]} rotation={[-Math.PI / 2, 0, 0]}>
					<planeGeometry args={[10, 10]} />
					<meshBasicMaterial color="#7d8590" />
				</mesh>
				<HeroCtx.Provider value>
					<Kid look={LEO} position={[0, 0, -0.5]} pose={{rotY: 0, walkPh: ph, stride: 0.62, lean: 0.05, ...swing(0.62)}} />
					<Kid look={STILLWELL} position={[0, 0, 0.9]} pose={{rotY: 0, walkPh: ph, stride: 0.8, lean: 0.07, ...swing(0.48)}} />
				</HeroCtx.Provider>
			</ThreeCanvas>
		</AbsoluteFill>
	);
};
