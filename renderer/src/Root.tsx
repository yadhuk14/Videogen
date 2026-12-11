import React from "react";
import { Composition } from "remotion";
import { BridgeShort, BRIDGE_FRAMES } from "./videos/bridge/Bridge";
import { ToyLab, TOYLAB_FRAMES } from "./toys/ToyLab";
import { HubbleShort, HUBBLE_FRAMES } from "./videos/hubble/Hubble";
import { HubbleC, HUBBLEC_FRAMES } from "./videos/hubbleC/HubbleC";
import { MeteorNap, METEOR_FRAMES } from "./videos/meteorNap/MeteorNap";
import { MoonBears, MOONBEARS_FRAMES } from "./videos/moonBears/MoonBears";
import { PaperPlane, PAPERPLANE_FRAMES } from "./videos/paperPlane/PaperPlane";
import { PaperJet, PAPERJET_FRAMES } from "./videos/paperJet/PaperJet";
import { EarthJump, EARTHJUMP_FRAMES } from "./videos/earthJump/EarthJump";
import { GiantDrop, GIANTDROP_FRAMES } from "./videos/giantDrop/GiantDrop";
import { WindowHole, WINDOWHOLE_FRAMES } from "./videos/windowHole/WindowHole";
import { PumpStop, PUMPSTOP_FRAMES } from "./videos/pumpStop/PumpStop";
import { CatBox, CATBOX_FRAMES } from "./videos/catBox/CatBox";
import { Contrail, CONTRAIL_FRAMES } from "./videos/contrail/Contrail";
import { RiverFire, RIVERFIRE_FRAMES } from "./videos/riverFire/RiverFire";
import { LakeVanish, LAKEVANISH_FRAMES } from "./videos/lakeVanish/LakeVanish";
import { LottoLoop, LOTTOLOOP_FRAMES } from "./videos/lottoLoop/LottoLoop";
import { AmbShort1, AmbShort2, AMB_S1, AMB_S2 } from "./videos/ambulance/Shorts";
import { AmbMain, AMB_MAIN } from "./videos/ambulance/Main";
import { ThMain, ThS1, ThS2 } from "./videos/ambulance/Thumbs";

export const Root: React.FC = () => (
  <>
    <Composition id="BridgeShort" component={BridgeShort} durationInFrames={BRIDGE_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="HubbleShort" component={HubbleShort} durationInFrames={HUBBLE_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="HubbleC" component={HubbleC} durationInFrames={HUBBLEC_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="MeteorNap" component={MeteorNap} durationInFrames={METEOR_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="MoonBears" component={MoonBears} durationInFrames={MOONBEARS_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="PaperPlane" component={PaperPlane} durationInFrames={PAPERPLANE_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="PaperJet" component={PaperJet} durationInFrames={PAPERJET_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="EarthJump" component={EarthJump} durationInFrames={EARTHJUMP_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="GiantDrop" component={GiantDrop} durationInFrames={GIANTDROP_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="WindowHole" component={WindowHole} durationInFrames={WINDOWHOLE_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="PumpStop" component={PumpStop} durationInFrames={PUMPSTOP_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="LakeVanish" component={LakeVanish} durationInFrames={LAKEVANISH_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="LottoLoop" component={LottoLoop} durationInFrames={LOTTOLOOP_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="CatBox" component={CatBox} durationInFrames={CATBOX_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Contrail" component={Contrail} durationInFrames={CONTRAIL_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="RiverFire" component={RiverFire} durationInFrames={RIVERFIRE_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="AmbShort1" component={AmbShort1} durationInFrames={AMB_S1.total} fps={30} width={1080} height={1920} />
    <Composition id="AmbShort2" component={AmbShort2} durationInFrames={AMB_S2.total} fps={30} width={1080} height={1920} />
    <Composition id="AmbMain" component={AmbMain} durationInFrames={AMB_MAIN.total} fps={30} width={1920} height={1080} />
    <Composition id="AmbThumbMain" component={ThMain} durationInFrames={300} fps={30} width={1920} height={1080} />
    <Composition id="AmbThumbS1" component={ThS1} durationInFrames={300} fps={30} width={1080} height={1920} />
    <Composition id="AmbThumbS2" component={ThS2} durationInFrames={300} fps={30} width={1080} height={1920} />
    <Composition id="ToyLab" component={ToyLab} durationInFrames={TOYLAB_FRAMES} fps={30} width={1080} height={1920} />
  </>
);
