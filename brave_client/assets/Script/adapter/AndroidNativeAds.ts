import { IAsync } from "../api/event/IAsync";
import { ITimer } from "../api/timer/ITimer";
import { Proto } from "../proto/Proto";

export default class AndroidNativeAds {
    static PACKNAME: string = "org/cocos2dx/javascript/AppActivity";

    /**
     * 展示banner
     * @returns 
     */
    static showBannerAd(pannelName = "没有名字") {
    }

    /**
     * 隐藏banner
     * @returns 
     */
    static hideBannerAd() {
    }

    /**
     * 展示插屏广告
     * @returns 
     */
    static showInterstitialAd() {
    }

    /**
     * 展示激励视频
     * @returns 
     */
    static showRewardVideoAd(params = { success: () => { }, fail: () => { } }) {
        const { success, fail } = params;

        if (cc.sys.platform == cc.sys.ANDROID) {
            (window as any).AndroidCallBack.initCallback(success, fail);
            jsb.reflection.callStaticMethod(this.PACKNAME, "TTRewardVideoShow", "()V");
        } else {
            success();
            //fail();
        }
    }

    /**
     * 展示全屏视频
     * @returns 
     */
    static showFullVideoAd(callback: Function) {
    }

    /**
     * 输出调试信息
     * @returns 
     */
    static showLog(mag) {
        if (cc.sys.platform !== cc.sys.ANDROID) return;
        jsb.reflection.callStaticMethod(this.PACKNAME, "showLog", "(Ljava/lang/String;)V", mag);
    }
}
