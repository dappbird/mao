import { E_AsyncEvent } from '../../game/E_AsyncEvent';
import { IAsync } from '../event/IAsync';
import { E_Timer } from '../timer/E_Timer';
import { ITimer } from '../timer/ITimer';
import { ApiUtils } from '../utils/ApiUtils';

/**推送的数据 */
export class NetSendData {
    /**标志 */
    public id: number;
    /**标志 */
    public flag: any;
    /**发送参数 */
    public params: any;
    /**优先级 */
    public priority: number;
    /**发送的目标地址 */
    public url: string | undefined;
    /**发送的数据 */
    public data: any;
    /**反馈数据类型 */
    public responseType: string | undefined;
}

/**联网 */
export abstract class NetBase {
    /**超时时间 */
    public static readonly TIME_OUT = E_Timer.Second * 5;
    /**发送的协议序号 */
    private static NET_SENDING_ID = 1;

    /**网络开始工作 */
    protected isNetInWork = false;
    /**上次发送时间（成功or超时就清0） */
    private lastSendingTime: number;
    /**超时时间 */
    private timeoutDuration: number;
    /**发送数量 */
    private waitSendingCount: number;
    /**缓存发送数据 */
    private waitSendingDatas: NetSendData[];

    /**缓存接收数据 */
    private receiveDatas: any[];
    /**数据接受反馈对象 */
    private responeCaller: any;
    /**数据接受反馈地址 */
    private responeCallback: (msg: any) => void;

    /**上次提示时间 */
    private lastConsoleTime = 0;
    /**前一次发送时间 */
    private lastSendedTime = 0;

    /**初始化 */
    protected initNet(caller: any, callback: (msg: any) => void, timeOut?: number) {
        const myself = this;
        myself.responeCaller = caller;
        myself.responeCallback = callback;
        myself.waitSendingDatas = [];
        myself.receiveDatas = [];
        myself.lastSendingTime = 0;
        myself.waitSendingCount = 0;
        myself.timeoutDuration = timeOut || NetBase.TIME_OUT;
    }

    /**清空等待发送的数据 */
    public clearSending(): void {
        this.waitSendingCount = 0;
        const ds = this.waitSendingDatas;
        for (let i = ds.length - 1; i >= 0; i--) {
            this.clearSendingData(ds[i]);
        }
    }

    /**清空发送数据 */
    private clearSendingData(data: NetSendData): void {
        data.id = 0;
        data.flag = undefined;
        data.url = undefined;
        data.data = undefined;
        data.responseType = undefined;
        data.params = undefined;
    }

    /**清空接收到的数据*/
    public clearReceive(): void {
        const recvs = this.receiveDatas;
        for (let i = recvs.length - 1; i >= 0; i--) {
            recvs[i] = undefined;
        }
        recvs.length = 0;
    }

    /**清空所有 */
    public clearAll(): void {
        this.clearSending();
        this.clearReceive();
        this.lastSendingTime = 0;
    }

    /**清空 */
    public close(): void {
        this.clearAll();
        this.channelInactive();
    }

    /**当前等待发送的协议数量 */
    public getWaitSendingCount(): number {
        return this.waitSendingCount;
    }

    /**开始可以收发 */
    protected channelActive(): void {
        ITimer.loop(E_Timer.Second / 60, this, this.onNetDataProcess);
        this.isNetInWork = true;
    }

    /**不能收发 */
    protected channelInactive(): void {
        this.isNetInWork = false;
        ITimer.clear(this, this.onNetDataProcess);
    }

    /**获取发送结构体 */
    public getSendingData(id: number): NetSendData {
        const ds = this.waitSendingDatas;
        for (let i = this.waitSendingCount - 1; i >= 0; i--) {
            if (ds[i].id === id) {
                return ds[i];
            }
        }
    }

    /**发送数据 + 自动去重(数据+发送优先级，优先级越高越优先，默认5) */
    public send(url: string, data: any, flag = undefined, priority = 5, responseType = 'arraybuffer'): number {
        const ds = this.waitSendingDatas;

        //过滤重复请求
        if (data && data instanceof ArrayBuffer) {
            for (let i = this.waitSendingCount - 1; i >= 0; i--) {
                const pd = ds[i];
                //标志不同
                if (url !== pd.url
                    || flag !== pd.flag
                    || responseType !== pd.responseType) {
                    continue;
                }
                //数据类型或者长度不同
                const pdd = pd.data as ArrayBuffer;
                if (!pdd
                    || !(pdd instanceof ArrayBuffer)
                    || pdd.byteLength !== data.byteLength) {
                    continue;
                }
                //数据即参数不同
                const x1 = new Uint8Array(data);
                const x2 = new Uint8Array(pdd);
                let same = true;

                for (let j = 0; j < data.byteLength; j++) {
                    if (x1[j] !== x2[j]) {
                        same = false;
                        break;
                    }
                }

                if (same) {
                    return 0;
                }
            }
        }

        //申请空间        
        const id = ++NetBase.NET_SENDING_ID;
        const pd = ds[this.waitSendingCount] || (new NetSendData());
        pd.id = id;
        pd.priority = priority;
        pd.url = url;
        pd.data = data;
        pd.responseType = responseType;

        //排序(优先级，时间，越后面的越优先)
        let insertIdx = 0;
        for (let i = this.waitSendingCount - 1; i >= 0; i--) {
            if (ds[i].priority < priority) {
                insertIdx = i + 1;
                break;
            }
            else {
                ds[i + 1] = ds[i];
            }
        }
        ds[insertIdx] = pd;
        this.waitSendingCount++;

        return id;
    }

    /**网络错误回调 */
    protected onNetError(e: any): void {
        this.lastSendingTime = 0;
        if (!ApiUtils.Released) {
            console.error('net error:', e);
        }
    }

    /**联网过程回调 */
    protected onNetProgress(e: any): void {
        if (!ApiUtils.Released) {
            console.error('net progress:', e);
        }
    }

    /**数据传输回调 */
    protected onNetReceive(e: any): void {
        if (!e) {
            return;
        }
        if (e instanceof ArrayBuffer) {
            this.receiveDatas.push(e);
        }
        else {
            const etype = typeof (e);
            if (etype === 'string' || etype === 'object') {
                this.receiveDatas.push(e);
            }
            else {
                console.error('unknown e type', e);
            }
        }
        this.lastSendingTime = 0;
    }

    /**处理收到的协议 */
    private onNetDataProcess(): void {

        //读取接收到的信息
        const recvMsgs = this.receiveDatas;
        if (recvMsgs.length > 0) {
            const cb = this.responeCallback;
            const cbr = this.responeCaller;
            const msgs = recvMsgs.splice(0, recvMsgs.length);

            if (ApiUtils.Released) {
                for (let i = 0; i < msgs.length; i++) {
                    try {
                        cb.call(cbr, msgs[i]);
                        msgs[i] = undefined;
                    }
                    catch (e) {
                        console.error('net receive data error:' + e);
                    }
                }
            }
            else {
                for (let i = 0; i < msgs.length; i++) {
                    cb.call(cbr, msgs[i]);
                    msgs[i] = undefined;
                }
            }
            return;  //对收到的信息处理完毕后，发送信息放到下一次处理
        }

        //超过一定时间就判定为发送失败
        const curTime = ITimer.getClientTime();
        if (this.lastSendingTime > 0) {
            if (curTime - this.lastSendingTime < this.timeoutDuration) {
                if (!ApiUtils.Released
                    && this.waitSendingCount > 0
                    && curTime - this.lastConsoleTime >= E_Timer.Second) {
                    console.error('net sending busy!', this.waitSendingCount);
                    this.lastConsoleTime = curTime;
                }
                return;
            }
            this.lastSendingTime = 0;
        }

        //发送未发送的信息，每次一条
        if (this.waitSendingCount > 0 && this.isNetInWork) {
            try {
                this.waitSendingCount--;
                const sendData = this.waitSendingDatas[this.waitSendingCount];
                if (sendData) {
                    this.sendData(sendData);
                    this.lastSendingTime = curTime;
                    this.lastSendedTime = curTime;
                    IAsync.dispatch(IAsync.getEventId(E_AsyncEvent.NetSend), sendData.id, sendData.params);
                    this.clearSendingData(sendData);
                }
            }
            catch (e) {
                console.error('net url error:' + e);
            }
        }
        else {
            //用来启动可能存在的超时判定，广播要发下一条信息
            IAsync.dispatch(IAsync.getEventId(E_AsyncEvent.NetSend), 0);
        }
    }

    /**上次发送时间 */
    public getLastSendTime(): number {
        return this.lastSendedTime;
    }

    /**发送具体数据 */
    protected abstract sendData(data: NetSendData): void;
}