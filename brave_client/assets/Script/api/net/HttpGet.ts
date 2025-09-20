import { NetEvent } from './NetEvent'
import { HttpRequest } from './HttpRequest'
import { ITimer } from '../timer/ITimer'
import { IAsync } from '../event/IAsync';
import { E_AsyncEvent } from '../../game/E_AsyncEvent';


/**HTTP GET 模式 */
export class HttpGet {
    /**通讯句柄 */
    private hr: HttpRequest;
    /**回调 */
    private callback: Function | undefined;
    /**回调对象 */
    private caller: any;
    /**连接头 */
    private heads: string[];
    /**链接地址 */
    private connectUrl: string;

    public constructor(caller?: any, callback?: Function) {
        const hr = this.hr = new HttpRequest();
        hr.on(NetEvent.PROGRESS, this, this.onHttpRequestProgress);
        hr.on(NetEvent.COMPLETE, this, this.onHttpRequestComplete);
        hr.on(NetEvent.ERROR, this, this.onHttpRequestError);
        this.caller = caller;
        this.callback = callback;
    }

    /**释放 */
    public destroy(): void {
    }

    /**
     * 设置IP地址
     * @param url 地址
     * @param type 返回类型
     * @param timeout 超时时间
     * @param showLoadingDelay 显示加载中 <0-不需要
     */
    public getUrl(url: string, type?: string, timeout = 5000, showLoadingDelay = 360): void {
        this.connectUrl = url;
        this.hr.send(url, undefined, 'get', type || 'json', this.heads);
        ITimer.once(timeout, this, this.completeCallback, [false, 'timeout']);
        //默认调起
        if (showLoadingDelay >= 0) {
            if (showLoadingDelay === 0) {
                this.onShowLoadingWnd();
            }
            else {
                ITimer.once(showLoadingDelay, this, this.onShowLoadingWnd);
            }
        }
    }

    /**网络错误回调 */
    private onHttpRequestError(e: NetEvent): void {
        console.error('http error:', e);
        this.completeCallback(false, e);
    }

    /**联网过程回调 */
    private onHttpRequestProgress(e: any): void {

    }

    /**数据传输回调 */
    private onHttpRequestComplete(): void {
        this.completeCallback(true, this.hr.data);
    }

    /**完毕回调 */
    private completeCallback(success: boolean, data: any): void {
        ITimer.clear(this, this.completeCallback);
        ITimer.clear(this, this.onShowLoadingWnd);
        this.offShowLoadingWnd();
        this.connectUrl = undefined;

        if (!this.callback) {
            return;
        }
        if (this.caller) {
            this.callback.call(this.caller, success, data);
        }
        else {
            this.callback(success, data);
        }
        this.callback = undefined;
    }

    /**显示加载中 */
    private onShowLoadingWnd(): void {
        IAsync.dispatch(IAsync.getEventId(E_AsyncEvent.NetLoadingShow), true, this.connectUrl);
    }

    /**不显示加载中 */
    private offShowLoadingWnd(): void {
        IAsync.dispatch(IAsync.getEventId(E_AsyncEvent.NetLoadingShow), false, this.connectUrl);
    }
}