import { IAsync } from "../api/event/IAsync";
import { E_Timer } from "../api/timer/E_Timer";
import { ITimer } from "../api/timer/ITimer";
import { MyServer } from "../data/MyServer";
import { E_Proto } from "../proto/E_Proto";
import { Proto } from "../proto/Proto";
import { SuspendTip } from "../wnds/com/SuspendTip";
import { E_ConfirmWndType, WndConfirmDialog } from "../wnds/com/WndConfirmDialog";
import { E_AsyncEvent } from "./E_AsyncEvent";
import { GameMain } from "./GameMain";


/**游戏重连 */
export class Reconnect {

    /**断线重连 */
    public static init(): void {

        let reconnectRetryCount = 0;
        let firstReconnectTime = 0;
        let lastReconnectTime = 0;
        let inProcessReConnect = false;

        let successTime = 0;
        let faildTime = 0;

        //提示掉线
        const tipOffLine = () => {
            reconnectRetryCount = 0;
            MyServer.bOfflineTipWndExist = true;
            WndConfirmDialog.open('提示', '您已掉线，请重新登录', () => {
                MyServer.clearNet();
                //TODO 添加需要清理的数据


                //重新载入
                GameMain.reLogin();
                MyServer.bOfflineTipWndExist = false;
            }, E_ConfirmWndType.Notify);
        };

        //执行重连
        let reconnect: Function;
        {
            //重连成功
            const conSuccess = () => {
                inProcessReConnect = false;
                reconnectRetryCount = 0;
                firstReconnectTime = 0;

                successTime = ITimer.getClientTime();

                console.log(ITimer.getClientTime() + '\t重连成功');
            };

            //重连失败
            const connectFaild = () => {
                inProcessReConnect = false;
                reconnectRetryCount++;
                faildTime = ITimer.getClientTime();

                const pass = faildTime - firstReconnectTime;

                if (pass > E_Timer.Second * 9) {
                    tipOffLine();
                }
                else {
                    ITimer.clear(this, reconnect);
                    const delay = Math.min(1680, (reconnectRetryCount + 1) * 200);
                    const mytime = faildTime;
                    ITimer.once(delay, this, () => {
                        if (faildTime === mytime) {
                            reconnect();        //如果后面持续性回调失败，只执行最后一次
                        }
                    });
                }
            };

            //监听重连操作
            const listener = (code: number) => {
                if (code === 0) {
                    conSuccess();
                }
                else {
                    connectFaild();
                }
                return true;
            };

            //重连操作
            reconnect = () => {

                //如果失败延迟的时候重连成功，就放弃重连
                if (faildTime > 0 && successTime > faildTime) {
                    successTime = 0;
                    faildTime = 0;
                    return;
                }

                lastReconnectTime = ITimer.getClientTime();

                if (inProcessReConnect) {
                    IAsync.off(Proto.getEventID(E_Proto.ReLogin), this, listener);
                    connectFaild();
                }
                else {
                    inProcessReConnect = true;
                    MyServer.initNet((success: boolean) => {
                        if (!success) {
                            connectFaild();
                            return;
                        }

                        const player = MyServer.sdPlayer;
                        if (!player || player.playerId === 0) {
                            connectFaild();
                            return;
                        }

                        let token = player.playerId + '';
                        token += '`~,~`' + player.playerInfo.nickname;
                        token += '`~,~`' + player.userId;
                        IAsync.on(Proto.reqRelogin(token), this, listener);     //发送重连协议

                        console.log(ITimer.getClientTime() + '\treq relogin token = ' + player.playerId);
                    });
                }
            };
        }

        //网络无效监听
        {
            let lastSendFrame = 0;
            IAsync.on(IAsync.getEventId(E_AsyncEvent.NetInactive), this, () => {
                if (MyServer.bOfflineTipWndExist) {
                    return;
                }

                successTime = 0;
                faildTime = 0;

                if (MyServer.isOnLine) {
                    if (lastSendFrame !== ITimer.getFrame()) {
                        lastSendFrame = ITimer.getFrame();
                        if (reconnectRetryCount <= 0) {
                            firstReconnectTime = ITimer.getClientTime();
                        }
                        MyServer.clearNet();
                        MyServer.isOnLine = true;  //reconnet的时候判断
                        reconnect();
                    }
                }
                else {
                    reconnectRetryCount = 0;
                    SuspendTip.add('无法连接服务器');
                }
            });
        }
    }
}