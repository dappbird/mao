
// 安卓层回调
export default class AndroidCallBack {
    static success: any;
    static fail: any;
    // static success;

    // static fail;

    static initCallback(success, fail) {
        this.clearCallback();
        this.success = success;
        this.fail = fail;
    }

    static clearCallback() {
        if (this.success) {
            this.success = null;
        }
        if (this.fail) {
            this.fail = null;
        }
    }

    /**成功回调 */
    static successFun() {
        if (this.success && typeof this.success == 'function') {
            this.success();
           // AndroidNativeAds.showLog('success回调成功');
        } else {
           // AndroidNativeAds.showLog('没有找到成功回调函数，请检查游戏');
        }
        this.clearCallback();
    }

    static failFun() {
        if (this.fail && typeof this.fail == 'function') {
            this.fail();
           // AndroidNativeAds.showLog('fail回调成功');
        } else {
          //  AndroidNativeAds.showLog('没有找到失败回调函数，请检查游戏');
        }
        this.clearCallback();
    }

    static testFunAS() {
        console.log('hcx-安卓调用成功');
    }
}
