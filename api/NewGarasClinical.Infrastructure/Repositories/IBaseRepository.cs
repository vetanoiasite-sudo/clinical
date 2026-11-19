using System.Linq.Expressions;

namespace NewGarasClinical.Infrastructure.Repositories
{
    /// <summary>Trimmed-down copy of Garas-Transportation-API's IBaseRepository —
    /// only the members this slice of the clinical module actually needs.</summary>
    public interface IBaseRepository<T, TKey> where T : class
    {
        T GetById(TKey id);
        Task<T> GetByIdAsync(TKey id);
        IEnumerable<T> GetAll();
        T Find(Expression<Func<T, bool>> criteria);
        IEnumerable<T> FindAll(Expression<Func<T, bool>> criteria);
        IQueryable<T> FindAllQueryable(Expression<Func<T, bool>> criteria);
        PagedList<T> FindAllPaging(Expression<Func<T, bool>> criteria, int? currentPage, int? numberOfItemsPerPage);
        T Add(T entity);
        T Update(T entity);
        void Delete(T entity);
        bool Any(Expression<Func<T, bool>> predicate);
    }
}
