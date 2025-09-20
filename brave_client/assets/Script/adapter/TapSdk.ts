import { MyServer } from "../data/MyServer";

/**
 * tapsdk
 */
export abstract class TapSdk {
    /**ID */
    public static clientid = "DhbPkixmcOUqcYAJLT";

    /**ClientToken */
    public static clientToken = "RT9Qr6Awex4O5n4TTpxEiNMNGn9La0ldpEtrXAf8";

    /**serverUrl你的游戏 > 游戏服务 > 基本信息 > 域名配置 > API */
    public static serverUrl = "https://dhbpkixm.cloud.tds1.tapapis.cn";

    public static taptapPakegeName = "org/cocos2dx/javascript/AppActivity";

    /**
     * tapSDK登入
     */
    public static tapSDKLogin(): void {
        if (cc.sys.platform == cc.sys.ANDROID) {
            let uid = MyServer.sdPlayer.userId + '';
            let uName = MyServer.sdPlayer.playerInfo.nickname;
            jsb.reflection.callStaticMethod(this.taptapPakegeName, "tapTapLogin", "(Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;)V",
                this.clientid,
                uid,
                uName,
            );
        }
    }

}