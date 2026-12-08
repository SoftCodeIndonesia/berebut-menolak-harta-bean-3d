import { Config } from '@remotion/cli/config';

Config.setVideoImageFormat('jpeg');
Config.setJpegQuality(90);
Config.setPixelFormat('yuv420p');
Config.setCodec('h264');
Config.setOverwriteOutput(true);
Config.setConcurrency(1);
Config.setTimeoutInMilliseconds(120000);
Config.setChromiumOpenGlRenderer('angle');
