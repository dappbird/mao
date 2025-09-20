import { NetEvent } from './NetEvent'
import { SocketBase } from './SocketBase'
import { NetBase, NetSendData } from './NetBase'
import { E_AsyncEvent } from '../../game/E_AsyncEvent';
import { IAsync } from '../event/IAsync';


/**web socket */
export class WebSocket extends NetBase {

    /**链接实例 */
    private socket: SocketBase;
    /**目标主机 */
    private connectUrl: string;

    public constructor(caller: any, callback: (msg: any) => void, timeOut?: number) {
        super();
        this.initNet(caller, callback, timeOut);
        const socket = this.socket = new SocketBase();
        socket.on(NetEvent.OPEN, this, this.onSocketOpen);
        socket.on(NetEvent.CLOSE, this, this.onSocketClose);
        socket.on(NetEvent.MESSAGE, this, this.onMessageReveived);
        socket.on(NetEvent.ERROR, this, this.onConnectError);
    }

    /**打开链接 */
    private onSocketOpen(): void {
        console.log('web socket connected');
        this.channelActive();
    }

    /**链接关闭 */
    private onSocketClose(): void {
        console.error('web socket closed');
        this.channelInactive();
    }

    /**链接错误 */
    private onConnectError(e: NetEvent): void {
        console.error('web socket error', e);
        this.channelInactive();
    }

    /**不能收发 */
    protected channelInactive(): void {
        super.channelInactive();
        this.connectUrl = undefined;
        IAsync.dispatch(IAsync.getEventId(E_AsyncEvent.NetInactive), this);
    }

    /**清空 */
    public close(): void {
        super.close();
        const socket = this.socket;
        if (socket) {
            if (socket.input) {
                socket.input.clear();
            }
            if (socket.output) {
                socket.output.clear();
            }
            socket.close();
        }
    }

    /**收到消息 */
    private onMessageReveived(e: any): void {
        super.onNetReceive(e);
        this.socket.input.clear();
    }

    /**发送数据(数据+发送优先级，优先级越高越优先，默认5) */
    public send(url: string, data: any, flag = undefined, priority = 5, responseType = 'arraybuffer'): number {
        if (!this.connectUrl && url) {
            this.connectUrl = url;
            this.socket.close();
            this.socket.connectByUrl(url);
        }
        return super.send(url, data, flag, priority, responseType);
    }

    /**发送数据 */
    protected sendData(sendData: NetSendData): void {
        this.socket.send(sendData.data);
        this.socket.flush();
    }
}