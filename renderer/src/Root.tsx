import React from "react";
import { Composition } from "remotion";
import { BridgeShort, BRIDGE_FRAMES } from "./videos/bridge/Bridge";
import { ToyLab, TOYLAB_FRAMES } from "./toys/ToyLab";
import { HubbleShort, HUBBLE_FRAMES } from "./videos/hubble/Hubble";
import { HubbleC, HUBBLEC_FRAMES } from "./videos/hubbleC/HubbleC";
import { MeteorNap, METEOR_FRAMES } from "./videos/meteorNap/MeteorNap";

export const Root: React.FC = () => (
  <>
    <Composition id="BridgeShort" component={BridgeShort} durationInFrames={BRIDGE_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="HubbleShort" component={HubbleShort} durationInFrames={HUBBLE_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="HubbleC" component={HubbleC} durationInFrames={HUBBLEC_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="MeteorNap" component={MeteorNap} durationInFrames={METEOR_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="ToyLab" component={ToyLab} durationInFrames={TOYLAB_FRAMES} fps={30} width={1080} height={1920} />
  </>
);
