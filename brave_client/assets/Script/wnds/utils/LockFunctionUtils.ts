
import { E_FunctionUnLockId } from "../../data/defs/unlock/E_FunctionUnLockId";
import { SDFuction } from "../../data/server/SDFuction";
import { MyImage } from "../../api/nodes/MyImage";
import { Player } from "../../data/struct/Player";
import { ITimer } from "../../api/timer/ITimer";
import { MyServer } from "../../data/MyServer";
import { SuspendTip } from "../com/SuspendTip";

//锁定类型
export enum lockType {
    hide,
    gray,
}

/**
 * 功能解锁按钮设置
 */
export class LockFunctionUtils {
    /**是否开启功能解锁 */
    public static readonly isOpenUnlock = true;
    /**监听解锁
     * 
     * @param player 
     * @param BtnNode 
     * @param unlockID 
     * @param btnStateType 
     */
    public static listenUnLockState(player: Player, BtnNode: cc.Node, unlockID: E_FunctionUnLockId, btnStateType: lockType) {
        if (!this.isOpenUnlock) {
            return
        }
        let update = (isUnLock: boolean) => {
            if (btnStateType == lockType.hide) {
                if (BtnNode.active !== isUnLock) {
                    BtnNode.active = isUnLock;
                }
            } else if (btnStateType == lockType.gray) {
                BtnNode.color = !isUnLock ? cc.Color.GRAY : cc.Color.WHITE;

                if (BtnNode.children[0]) {
                    BtnNode.children[0].color = !isUnLock ? cc.Color.GRAY : cc.Color.WHITE;
                }
                if (BtnNode.children[1]) {
                    BtnNode.children[1].color = !isUnLock ? cc.Color.GRAY : cc.Color.WHITE;
                }
                let loackIcon = BtnNode.getChildByName('lockIcon') as MyImage
                if (!loackIcon) {
                    const lockImgUrl = this.getlockIconPath(unlockID);
                    loackIcon = new MyImage(lockImgUrl);
                    loackIcon.name = 'lockIcon';
                    BtnNode.addChild(loackIcon, 100);
                }
                loackIcon.active = !isUnLock;
            }
        }
        let unlockCheck = () => {
            let isUnlock = SDFuction.isUnlock(player, unlockID);
            if (isUnlock) {
                update(isUnlock);
                ITimer.clear(BtnNode, unlockCheck);
                return;
            }
            update(isUnlock);
        }
        ITimer.frameLoop(5, BtnNode, unlockCheck);
    }

    /**路径
     * 
     * @param unlockID 解锁ID
     * @returns 
     */
    private static getlockIconPath(unlockID: E_FunctionUnLockId) {
        if (E_FunctionUnLockId.lotterypet >= unlockID && unlockID >= E_FunctionUnLockId.lotterycoin) {
            return 'images/tongyong/zhaohuan_suo';
        }
        return 'images/tongyong/tongyong_suo';
    }

    /**展示解锁提示
     * 
     * @param lockID 解锁ID
     * @param cb 回调
     */
    public static isShowLockTips(lockID: number, cb: Function) {
        let player = MyServer.sdPlayer;
        if (SDFuction.isUnlock(player, lockID) || !LockFunctionUtils.isOpenUnlock) {
            cb();
        } else {
            let str = SDFuction.getFunctionUnlockString(player, lockID);
            SuspendTip.add(str);
        }
    }
}