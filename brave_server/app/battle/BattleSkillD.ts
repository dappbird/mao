import { DPDecimal } from "../api/decimal/DPDecimal";
import { DestroyedObj } from "../api/struct/DestroyedObj";



/**
 * 战斗技能数据
 */
export abstract class BattleSkillD extends DestroyedObj {

    /**ID */
    public skillId = 0;
    /**优先级 */
    public proprity = 0;
    /**等级 */
    public level = 0;
    /**cd */
    public CD = 0;

    /**上一次释放时间 */
    public releaseTime = 0;
    /**判断过概率 E_ProbabilityStatus */
    public probabilityStatus = 0;
    /**概率失败次数 */
    public probalilityFaildTimes = 0;

    /**可对死亡对象释放 */
    public bCanReleaseToDeadTarget = false;
    /**死亡后仍然可释放 */
    public bCanReleaseWhenDead = false;

    /**释放一次就自动销毁 */
    public bReleaseOnce = false;


    //--------------------

    /**初始CD */
    public initCD: DPDecimal = null;
    /**释放CD */
    public releaseCD: DPDecimal = null;
    /**能量消耗 */
    public manaCost: DPDecimal = null;
    /**概率，0代表肯定释放 */
    public probability: DPDecimal = null;


    /**
     * 构造函数
     */
    public constructor() {
        super();
        this.resetData();
    }

    /**
   * 重置数据
   */
    public resetData(): void {
        //
        this.skillId = 0;
        this.proprity = 0;
        this.level = 0;
        this.CD = 0;
        this.releaseTime = 0;
        this.probabilityStatus = 0;
        this.probalilityFaildTimes = 0;
        this.bCanReleaseToDeadTarget = false;
        this.bCanReleaseWhenDead = false;
        this.bReleaseOnce = false;
        //

        this.initCD?.destroy();
        this.releaseCD?.destroy();
        this.manaCost?.destroy();
        this.probability?.destroy();

        this.initCD = DPDecimal.create();
        this.releaseCD = DPDecimal.create();
        this.manaCost = DPDecimal.create();
        this.probability = DPDecimal.create();
    }
}