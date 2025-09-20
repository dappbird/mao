import { Byte } from '../../api/io/Byte';
import { HashMap } from '../../api/struct/HashMap';
import { SysArenaRewardInfo } from './SysArenaRewardInfo';



/**-系统.竞技场属性枚举*/
export const enum E_SysArena {
	/**奖励id*/
	RANK_REWARD_ID,
	/**奖励发放时间*/
	REWARD_GIVE_TIME,
	/**清排行榜时间*/
	CLEAR_RANK_TIME,
	/**上一赛季开始时间，0-没有*/
	LAST_RANK_START_TIME,
	/**奖励历史<结算时间, >*/
	HISTORY,
	/**枚举数量*/
	EnumCount
}


/**-系统.竞技场*/
export class SysArena {
	/**缓存池*/
	private static POOL: SysArena[] = [];

	/**创建入口*/
	public static create(json?: string): SysArena {
		const c = this.POOL.pop() || new SysArena();
		c._destroyed = false;
		c.resetProperty();
		if (json) {
			c.parse(json);
		}
		return c;
	}


	/**已释放*/
	protected _destroyed = false;
	/**奖励id (uint32)*/
	protected _rankRewardId: number;
	/**奖励发放时间 (long)*/
	protected _rewardGiveTime: number;
	/**清排行榜时间 (long)*/
	protected _clearRankTime: number;
	/**上一赛季开始时间，0-没有 (long)*/
	protected _lastRankStartTime: number;
	/**奖励历史<结算时间, >*/
	protected _history: HashMap<number, SysArenaRewardInfo> = null;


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
		if (SysArena.POOL.indexOf(this) === -1) {
			SysArena.POOL.push(this);
		}
	}

	/**奖励id*/
	public get rankRewardId() {
		return this._rankRewardId;
	}


	/**奖励id*/
	public set rankRewardId(v: number) {
		this._rankRewardId = v;
	}


	/**奖励发放时间*/
	public get rewardGiveTime() {
		return this._rewardGiveTime;
	}


	/**奖励发放时间*/
	public set rewardGiveTime(v: number) {
		this._rewardGiveTime = v;
	}


	/**清排行榜时间*/
	public get clearRankTime() {
		return this._clearRankTime;
	}


	/**清排行榜时间*/
	public set clearRankTime(v: number) {
		this._clearRankTime = v;
	}


	/**上一赛季开始时间，0-没有*/
	public get lastRankStartTime() {
		return this._lastRankStartTime;
	}


	/**上一赛季开始时间，0-没有*/
	public set lastRankStartTime(v: number) {
		this._lastRankStartTime = v;
	}


	/**设置奖励历史<结算时间, >*/
	public putHistory(k: number, v: SysArenaRewardInfo): SysArenaRewardInfo {
		const ov = this._history.put(k, v);
		return ov;
	}


	/**获取奖励历史<结算时间, >*/
	public getHistory(k: number) {
		return this._history.get(k);
	}


	/**删除奖励历史<结算时间, >*/
	public removeHistory(k: number, autoDestroy = false): SysArenaRewardInfo {
		const ov = this._history.remove(k);
		if (autoDestroy && ov) {
			ov.destroy();
		}
		return ov;
	}


	/**获取奖励历史<结算时间, >映射表-键值(外部改变将导致出错，只能用于遍历)*/
	public getHistoryKeys(): number[] {
		return this._history.getKeys();
	}


	/**获取奖励历史<结算时间, >映射表-值(外部改变将导致出错，只能用于遍历)*/
	public getHistoryValues(): SysArenaRewardInfo[] {
		return this._history.getValues();
	}


	/**清空奖励历史<结算时间, >映射表*/
	public clearHistoryMap(autoDestroy = false): void {
		const ks = this._history.getKeys();
		for (let i = ks.length - 1; i >= 0; i--) {
			this.removeHistory(ks[i], autoDestroy);
		}
	}



	/**通过枚举获取值*/
	public getV(k: E_SysArena): any {
		switch (k) {
			case E_SysArena.RANK_REWARD_ID: return this._rankRewardId;
			case E_SysArena.REWARD_GIVE_TIME: return this._rewardGiveTime;
			case E_SysArena.CLEAR_RANK_TIME: return this._clearRankTime;
			case E_SysArena.LAST_RANK_START_TIME: return this._lastRankStartTime;
			case E_SysArena.HISTORY: return this._history;
			default: return null;
		}
	}


	/**通过枚举设置值*/
	public setV(k: E_SysArena, v: any): void {
		switch (k) {
			case E_SysArena.RANK_REWARD_ID: this._rankRewardId = v; break;
			case E_SysArena.REWARD_GIVE_TIME: this._rewardGiveTime = v; break;
			case E_SysArena.CLEAR_RANK_TIME: this._clearRankTime = v; break;
			case E_SysArena.LAST_RANK_START_TIME: this._lastRankStartTime = v; break;
			case E_SysArena.HISTORY: this._history = v; break;
			default: break;
		}
	}


	/**初始化*/
	public resetProperty(fromDestroy = false): void {
		//奖励id
		this._rankRewardId = 0;
		//奖励发放时间
		this._rewardGiveTime = 0;
		//清排行榜时间
		this._clearRankTime = 0;
		//上一赛季开始时间，0-没有
		this._lastRankStartTime = 0;
		//奖励历史<结算时间, >
		if (this._history) {
			const list = this._history.getValues();
			for (let i = 0, len = list.length; i < len; i++) {
				list[i].destroy();
			}
			this._history.clear();
		}
		else {
			this._history = new HashMap<number, SysArenaRewardInfo>();
		}
	}


	/**序列化*/
	public stringify(toString: boolean): string | any {
		const json: any = {};
		if (this._rankRewardId) {
			json.rankRewardId = this._rankRewardId;
		}
		if (this._rewardGiveTime) {
			json.rewardGiveTime = this._rewardGiveTime;
		}
		if (this._clearRankTime) {
			json.clearRankTime = this._clearRankTime;
		}
		if (this._lastRankStartTime) {
			json.lastRankStartTime = this._lastRankStartTime;
		}
		if (this._history.size() > 0) {
			const ks = this._history.getKeys();
			const vs = this._history.getValues();
			const list: string[] = [];
			for (let i = 0, len = vs.length; i < len; i++) {
				list[i] = vs[i].stringify(false);
			}
			json.history = [ks, list];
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
		if (json.rankRewardId) {
			this._rankRewardId = json.rankRewardId;
		}
		if (json.rewardGiveTime) {
			this._rewardGiveTime = json.rewardGiveTime;
		}
		if (json.clearRankTime) {
			this._clearRankTime = json.clearRankTime;
		}
		if (json.lastRankStartTime) {
			this._lastRankStartTime = json.lastRankStartTime;
		}
		if (json.history) {
			const ks: number[] = json.history[0] || (json.history.getKeys ? json.history.getKeys() : null);	//对象可能是json或者结构体
			const vs: string[] = json.history[1] || (json.history.getValues ? json.history.getValues() : null);
			if (ks && vs && ks.length === vs.length) {
				for (let i = 0, len = vs.length; i < len; i++) {
					this._history.put(ks[i], SysArenaRewardInfo.create(vs[i]));
				}
			}
		}
		return this;
	}


	/**序列化-二进制*/
	public toBytes(byte: Byte): void {
		if (!byte) {
			return;
		}
		byte.writeUint32(this._rankRewardId);
		byte.writeLongNumber(this._rewardGiveTime);
		byte.writeLongNumber(this._clearRankTime);
		byte.writeLongNumber(this._lastRankStartTime);
		//奖励历史<结算时间, >
		{
			const ks = this._history.getKeys();
			const vs = this._history.getValues();
			const len = ks.length;
			byte.writeUint16(len);
			for (let i = 0; i < len; i++) {
				byte.writeLongNumber(ks[i]);
				vs[i].toBytes(byte);
			}
		}
	}


	/**反序列化-二进制*/
	public fromBytes(byte: Byte): this {
		this.resetProperty();
		if (!byte) {
			return;
		}
		this._rankRewardId = byte.readUint32();
		this._rewardGiveTime = byte.readLongNumber();
		this._clearRankTime = byte.readLongNumber();
		this._lastRankStartTime = byte.readLongNumber();
		//奖励历史<结算时间, >
		{
			const len = byte.readUint16();
			for (let i = 0; i < len; i++) {
				const k = byte.readLongNumber();
				const v = SysArenaRewardInfo.create();
				v.fromBytes(byte);
				this._history.put(k, v);
			}
		}
		return this;
	}


	/**克隆*/
	public clone(): SysArena {
		const byte = Byte.createFromPool();
		this.toBytes(byte);
		byte.pos = 0;
		const clonev = SysArena.create().fromBytes(byte);
		Byte.recoverToPool(byte);
		return clonev;
	}


	/**比对不一致结果*/
	public getCompareInfo(other: SysArena): string {
		if (!other) {
			return null;
		}

		const updates: any[] = [];


		const jsonv = updates.length === 0 ? null : JSON.stringify(updates);
		return jsonv;
	}

}
