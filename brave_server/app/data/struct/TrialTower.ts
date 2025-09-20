import { Byte } from '../../api/io/Byte';
import { TrialTowerBuffRefrsh } from './TrialTowerBuffRefrsh';



/**试练塔属性枚举*/
export const enum E_TrialTower {
	/**当前id*/
	STAGE_ID,
	/**到达当前关卡的时间*/
	REACH_TIME,
	/**已击杀怪物数量*/
	KILLED,
	/**buff*/
	BUFF,
	/**上次领取每日奖励的时间*/
	DAILY_REWARD_GET_TIME,
	/**枚举数量*/
	EnumCount
}


/**试练塔*/
export class TrialTower {
	/**缓存池*/
	private static POOL: TrialTower[] = [];

	/**创建入口*/
	public static create(json?: string): TrialTower {
		const c = this.POOL.pop() || new TrialTower();
		c._destroyed = false;
		c.resetProperty();
		if (json) {
			c.parse(json);
		}
		return c;
	}


	/**已释放*/
	protected _destroyed = false;
	/**当前id (uint32)*/
	protected _stageId: number;
	/**到达当前关卡的时间 (long)*/
	protected _reachTime: number;
	/**已击杀怪物数量 (uint16)*/
	protected _killed: number;
	/**buff*/
	protected _buff: TrialTowerBuffRefrsh = null;
	/**上次领取每日奖励的时间 (long)*/
	protected _dailyRewardGetTime: number;


	/**构建函数-私有，防止外部创建*/
	private constructor() {
	}


	/**释放*/
	public destroy(): void {
		if (this._destroyed) {
			return;
		}
		this._destroyed = true;
		this.resetProperty(true);
		if (TrialTower.POOL.indexOf(this) === -1) {
			TrialTower.POOL.push(this);
		}
	}

	/**当前id*/
	public get stageId() {
		return this._stageId;
	}


	/**当前id*/
	public set stageId(v: number) {
		this._stageId = v;
	}


	/**到达当前关卡的时间*/
	public get reachTime() {
		return this._reachTime;
	}


	/**到达当前关卡的时间*/
	public set reachTime(v: number) {
		this._reachTime = v;
	}


	/**已击杀怪物数量*/
	public get killed() {
		return this._killed;
	}


	/**已击杀怪物数量*/
	public set killed(v: number) {
		this._killed = v;
	}


	/**buff*/
	public get buff() {
		return this._buff;
	}


	/**上次领取每日奖励的时间*/
	public get dailyRewardGetTime() {
		return this._dailyRewardGetTime;
	}


	/**上次领取每日奖励的时间*/
	public set dailyRewardGetTime(v: number) {
		this._dailyRewardGetTime = v;
	}



	/**通过枚举获取值*/
	public getV(k: E_TrialTower): any {
		switch (k) {
			case E_TrialTower.STAGE_ID: return this._stageId;
			case E_TrialTower.REACH_TIME: return this._reachTime;
			case E_TrialTower.KILLED: return this._killed;
			case E_TrialTower.BUFF: return this._buff;
			case E_TrialTower.DAILY_REWARD_GET_TIME: return this._dailyRewardGetTime;
			default: return null;
		}
	}


	/**通过枚举设置值*/
	public setV(k: E_TrialTower, v: any): void {
		switch (k) {
			case E_TrialTower.STAGE_ID: this._stageId = v; break;
			case E_TrialTower.REACH_TIME: this._reachTime = v; break;
			case E_TrialTower.KILLED: this._killed = v; break;
			case E_TrialTower.BUFF: this._buff = v; break;
			case E_TrialTower.DAILY_REWARD_GET_TIME: this._dailyRewardGetTime = v; break;
			default: break;
		}
	}


	/**初始化*/
	public resetProperty(fromDestroy = false): void {
		//当前id
		this._stageId = 0;
		//到达当前关卡的时间
		this._reachTime = 0;
		//已击杀怪物数量
		this._killed = 0;
		//buff
		if (this._buff) {
			this._buff.destroy();
			this._buff = null;
		}
		if (!fromDestroy) {
			this._buff = TrialTowerBuffRefrsh.create();
		}
		//上次领取每日奖励的时间
		this._dailyRewardGetTime = 0;
	}


	/**序列化*/
	public stringify(toString: boolean): string | any {
		const json: any = {};
		if (this._stageId) {
			json.stageId = this._stageId;
		}
		if (this._reachTime) {
			json.reachTime = this._reachTime;
		}
		if (this._killed) {
			json.killed = this._killed;
		}
		if (this._buff) {
			json.buff = this._buff.stringify(false);
		}
		if (this._dailyRewardGetTime) {
			json.dailyRewardGetTime = this._dailyRewardGetTime;
		}

		return toString ? JSON.stringify(json) : json;
	}


	/**反序列化*/
	public parse(jsonv: string | any): this {
		this.resetProperty();
		if (!jsonv) {
			return this;
		}
		const json = typeof (jsonv) === 'string' ? JSON.parse(jsonv) : jsonv;
		if (json.stageId) {
			this._stageId = json.stageId;
		}
		if (json.reachTime) {
			this._reachTime = json.reachTime;
		}
		if (json.killed) {
			this._killed = json.killed;
		}
		if (json.buff) {
			this._buff.destroy();
			this._buff = TrialTowerBuffRefrsh.create(json.buff);
		}
		if (json.dailyRewardGetTime) {
			this._dailyRewardGetTime = json.dailyRewardGetTime;
		}
		return this;
	}


	/**序列化-二进制*/
	public toBytes(byte: Byte): void {
		if (!byte) {
			return;
		}
		byte.writeUint32(this._stageId);
		byte.writeLongNumber(this._reachTime);
		byte.writeUint16(this._killed);
		this._buff.toBytes(byte);
		byte.writeLongNumber(this._dailyRewardGetTime);
	}


	/**反序列化-二进制*/
	public fromBytes(byte: Byte): this {
		this.resetProperty();
		if (!byte) {
			return;
		}
		this._stageId = byte.readUint32();
		this._reachTime = byte.readLongNumber();
		this._killed = byte.readUint16();
		this._buff.fromBytes(byte);
		this._dailyRewardGetTime = byte.readLongNumber();
		return this;
	}


	/**克隆*/
	public clone(): TrialTower {
		const byte = Byte.createFromPool();
		this.toBytes(byte);
		byte.pos = 0;
		const clonev = TrialTower.create().fromBytes(byte);
		Byte.recoverToPool(byte);
		return clonev;
	}


	/**比对不一致结果*/
	public getCompareInfo(other: TrialTower): string {
		if (!other) {
			return null;
		}

		const updates: any[] = [];

		if (this._stageId !== other._stageId) {
			updates.push(E_TrialTower.STAGE_ID, this._stageId);
		}
		if (this._killed !== other._killed) {
			updates.push(E_TrialTower.KILLED, this._killed);
		}
		//buff
		{
			const ui = this._buff.getCompareInfo(other._buff);
			if (ui && ui.length > 0) {
				updates.push(E_TrialTower.BUFF, ui);
			}
		}
		if (this._dailyRewardGetTime !== other._dailyRewardGetTime) {
			updates.push(E_TrialTower.DAILY_REWARD_GET_TIME, this._dailyRewardGetTime);
		}

		const jsonv = updates.length === 0 ? null : JSON.stringify(updates);
		return jsonv;
	}

}
