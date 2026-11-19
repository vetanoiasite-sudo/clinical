namespace NewGarasClinical.Infrastructure.Models.Common
{
    public class BaseResponse
    {
        public bool Result { get; set; }
        public List<Error> Errors { get; set; } = new List<Error>();
    }

    public class BaseResponseWithData<T> : BaseResponse
    {
        public T Data { get; set; }
    }

    public class BaseResponseWithDataAndHeader<T> : BaseResponse
    {
        public T Data { get; set; }
        public PaginationHeader PaginationHeader { get; set; }
    }

    /// <summary>Matches `PostResponseModel.fromJson` on the Flutter side exactly:
    /// {Result, Errors, ID, Message} — the id field is "ID" (all caps) there.</summary>
    public class PostResponseModel : BaseResponse
    {
        public long ID { get; set; }
        public string Message { get; set; }
    }

    /// <summary>Matches `DoctorScheduleDDLModel.fromJson`: {Result, Errors, DDLList:[{Name, ID}]}.</summary>
    public class DdlItem
    {
        public string ID { get; set; }
        public string Name { get; set; }
        /// <summary>Additive — null for DDLs with no stored Arabic name
        /// (e.g. doctor list). Lets the frontend show both languages at once
        /// instead of only whichever one the seed data happened to use.</summary>
        public string NameAr { get; set; }
    }

    public class DoctorScheduleDdlResponse : BaseResponse
    {
        public List<DdlItem> DDLList { get; set; } = new List<DdlItem>();
    }
}
