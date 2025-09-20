import { ITimer } from "../../api/timer/ITimer";
import { BattleManager } from "../../battle/BattleManager";



/**
 * 战斗入口
 */
export abstract class BattleInterface {


    /**初始化 */
    public static init(): void {
        ITimer.frameLoop(1, this, this.loop);
    }


    /**释放 */
    public static destroy(): void {
        const ks = BattleManager.battleMap.getKeys();
        for (let i = ks.length - 1; i >= 0; i--) {
            BattleManager.removeBattle(ks[i]);
        }
    }


    /**
     * 更新
     */
    private static loop(): void {
        BattleManager.loop(ITimer.getDt());
    }
}