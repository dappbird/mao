import { Byte } from '../../api/io/Byte';



/**-系统.世界boss奖励信息属性枚举*/
export const enum E_SysWorldBossRewardInfo {
	/**奖励时间*/
	TIME,
	/**排名，i=playerId,i+1=score*/
	RANK,
	/**未发放的序号*/
	UNDO_INDEX,
	/**枚举数量*/
	EnumCount
}


/**-系统.世界boss奖励信息*/
export class SysWorldBossRewardInfo {
	/**缓存池*/
	private static POOL: SysWorldBossRewardInfo[] = [];

	/**创建入口*/
	public static create(json?: string): SysWorldBossRewardInfo {
		const c = this.POOL.pop() || new SysWorldBossRewardInfo();
		c._destroyed = false;
		c.resetProperty();
		if (json) {
			c.parse(json);
		}
		return c;
	}


	/**已释放*/
	protected _destroyed = false;
	/**奖励时间 (long)*/
	protected _time: number;
	/**排名，i=playerId,i+1=score (long)*/
	protected _rank: number[] = [];
	/**未发放的序号 (uint32)*/
	protected _undoIndex: number[] = [];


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
		if (SysWorldBossRewardInfo.POOL.indexOf(this) === -1) {
			SysWorldBossRewardInfo.POOL.push(this);
		}
	}

	/**奖励时间*/
	public get time() {
		return this._time;
	}


	/**奖励时间*/
	public set time(v: number) {
		this._time = v;
	}


	/**增加排名，i=playerId,i+1=score*/
	public addRank(v: number): void {
		if (this._rank.indexOf(v) === -1) {
			this._rank.push(v);
		}
	}

	/**删除排名，i=playerId,i+1=score*/
	public removeRank(v: number): void {
		const idx = this._rank.indexOf(v);
		if (idx >= 0) {
			this._rank.splice(idx, 1);
		}
	}

	/**获取排名，i=playerId,i+1=score列表*/
	public getRankList(): number[] {
		return this._rank;
	}

	/**增加未发放的序号*/
	public addUndoIndex(v: number): void {
		if (this._undoIndex.indexOf(v) === -1) {
			this._undoIndex.push(v);
		}
	}

	/**删除未发放的序号*/
	public removeUndoIndex(v: number): void {
		const idx = this._undoIndex.indexOf(v);
		if (idx >= 0) {
			this._undoIndex.splice(idx, 1);
		}
	}

	/**获取未发放的序号列表*/
	public getUndoIndexList(): number[] {
		return this._undoIndex;
	}


	/**通过枚举获取值*/
	public getV(k: E_SysWorldBossRewardInfo): any {
		switch (k) {
			case E_SysWorldBossRewardInfo.TIME: return this._time;
			case E_SysWorldBossRewardInfo.RANK: return this._rank;
			case E_SysWorldBossRewardInfo.UNDO_INDEX: return this._undoIndex;
			default: return null;
		}
	}


	/**通过枚举设置值*/
	public setV(k: E_SysWorldBossRewardInfo, v: any): void {
		switch (k) {
			case E_SysWorldBossRewardInfo.TIME: this._time = v; break;
			case E_SysWorldBossRewardInfo.RANK: this._rank = v; break;
			case E_SysWorldBossRewardInfo.UNDO_INDEX: this._undoIndex = v; break;
			default: break;
		}
	}


	/**初始化*/
	public resetProperty(fromDestroy = false): void {
		//奖励时间
		this._time = 0;
		//排名，i=playerId,i+1=score
		if (this._rank) {
			this._rank.length = 0;
		}
		else {
			this._rank = [];
		}
		//未发放的序号
		if (this._undoIndex) {
			this._undoIndex.length = 0;
		}
		else {
			this._undoIndex = [];
		}
	}


	/**序列化*/
	public stringify(toString: boolean): string | any {
		const json: any = {};
		if (this._time) {
			json.time = this._time;
		}
		if (this._rank) {
			json.rank = this._rank;
		}
		if (this._undoIndex) {
			json.undoIndex = this._undoIndex;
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
		if (json.time) {
			this._time = json.time;
		}
		if (json.rank) {
			this._rank = json.rank;
		}
		if (json.undoIndex) {
			this._undoIndex = json.undoIndex;
		}
		return this;
	}


	/**序列化-二进制*/
	public toBytes(byte: Byte): void {
		if (!byte) {
			return;
		}
		byte.writeLongNumber(this._time);
		//排名，i=playerId,i+1=score
		{
			const list = this._rank;
			if (list) {
				byte.writeUint32(list.length);
				for (let i = 0, len = list.length; i < len; i++) {
					byte.writeLongNumber(list[i]);
				}
			}
			else {
				byte.writeUint32(0);
			}
		}
		//未发放的序号
		{
			const list = this._undoIndex;
			if (list) {
				byte.writeUint32(list.length);
				for (let i = 0, len = list.length; i < len; i++) {
					byte.writeUint32(list[i]);
				}
			}
			else {
				byte.writeUint32(0);
			}
		}
	}


	/**反序列化-二进制*/
	public fromBytes(byte: Byte): this {
		this.resetProperty();
		if (!byte) {
			return;
		}
		this._time = byte.readLongNumber();
		//排名，i=playerId,i+1=score
		{
			const len = byte.readUint32();
			for (let i = 0; i < len; i++) {
				this._rank[i] = byte.readLongNumber();
			}
		}
		//未发放的序号
		{
			const len = byte.readUint32();
			for (let i = 0; i < len; i++) {
				this._undoIndex[i] = byte.readUint32();
			}
		}
		return this;
	}


	/**克隆*/
	public clone(): SysWorldBossRewardInfo {
		const byte = Byte.createFromPool();
		this.toBytes(byte);
		byte.pos = 0;
		const clonev = SysWorldBossRewardInfo.create().fromBytes(byte);
		Byte.recoverToPool(byte);
		return clonev;
	}


	/**比对不一致结果*/
	public getCompareInfo(other: SysWorldBossRewardInfo): string {
		if (!other) {
			return null;
		}

		const updates: any[] = [];


		const jsonv = updates.length === 0 ? null : JSON.stringify(updates);
		return jsonv;
	}

}
