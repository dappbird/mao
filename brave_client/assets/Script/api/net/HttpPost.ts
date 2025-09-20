import { NetEvent } from './NetEvent'
import { HttpRequest } from './HttpRequest'
import { NetBase, NetSendData } from './NetBase'

/**http post 模式 */
export class MyHttpPost extends NetBase {
    /**连接头文件 */
    private static readonly HEADERS = ['Content-Type', 'application/x-protobuf'];
    /**通讯句柄 */
    private httpRequest: HttpRequest;

    public constructor(caller: any, callback: (msg: any) => void, timeOut?: number) {
        super();
        this.initNet(caller, callback, timeOut);
        this.isNetInWork = true;
        const hr = this.httpRequest = new HttpRequest();
        hr.on(NetEvent.PROGRESS, this, this.onNetProgress);
        hr.on(NetEvent.COMPLETE, this, this.onNetReceive);
        hr.on(NetEvent.ERROR, this, this.onNetError);
    }

    /**清空 */
    public close(): void {
        if (this.httpRequest) {
            this.httpRequest.offAll();
            delete this.httpRequest;
        }
        super.close();
    }

    /**发送数据 */
    protected sendData(sendData: NetSendData): void {
        this.httpRequest.send(sendData.url, sendData.data, 'post', sendData.responseType, MyHttpPost.HEADERS);
    }
}